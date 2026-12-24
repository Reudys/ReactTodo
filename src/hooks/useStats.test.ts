import { describe, it, expect, afterEach, vi } from "vitest";
import { renderHook, act, cleanup } from "@testing-library/react";
import { computeStats } from "./useStats";
import { useTodos } from "./useTodos";
import type { Todo } from "../types/todo";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const makeTodo = (overrides: Partial<Todo>): Todo => ({
  id: "1",
  text: "Task",
  completed: false,
  createdAt: 0,
  priority: null,
  deadline: null,
  category: null,
  ...overrides,
});

const dayKeyOf = (ts: number): string => {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const todayKey = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

describe("computeStats", () => {
  describe("Resumen general", () => {
    it("resumen general con mezcla de completadas y pendientes", () => {
      const todos: Todo[] = [
        makeTodo({ id: "1", completed: false, createdAt: 0 }),
        makeTodo({ id: "2", completed: true, createdAt: 0 }),
        makeTodo({ id: "3", completed: false, createdAt: 0 }),
      ];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.total).toBe(3);
      expect(stats.completed).toBe(1);
      expect(stats.pending).toBe(2);
      expect(stats.completionPercentage).toBeCloseTo(100 / 3, 5);
    });

    it("colección vacía", () => {
      const stats = computeStats([], "2026-12-22");
      expect(stats.total).toBe(0);
      expect(stats.completed).toBe(0);
      expect(stats.pending).toBe(0);
      expect(stats.completionPercentage).toBe(0);
      expect(stats.dailyCounts).toEqual([]);
      expect(stats.activeDays).toBe(0);
      expect(stats.averageCreatedPerActiveDay).toBe(0);
      expect(stats.byPriority).toEqual({ high: 0, medium: 0, low: 0, none: 0 });
      expect(stats.byCategory).toEqual({ trabajo: 0, personal: 0, estudios: 0, hogar: 0, none: 0 });
    });

    it("todas las tareas pendientes", () => {
      const todos = [makeTodo({ id: "1" }), makeTodo({ id: "2" })];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.total).toBe(2);
      expect(stats.completed).toBe(0);
      expect(stats.pending).toBe(2);
      expect(stats.completionPercentage).toBe(0);
      expect(stats.byPriority).toEqual({ high: 0, medium: 0, low: 0, none: 2 });
      expect(stats.byCategory).toEqual({ trabajo: 0, personal: 0, estudios: 0, hogar: 0, none: 2 });
    });

    it("todas las tareas completadas", () => {
      const todos = [
        makeTodo({ id: "1", completed: true }),
        makeTodo({ id: "2", completed: true }),
      ];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.total).toBe(2);
      expect(stats.completed).toBe(2);
      expect(stats.pending).toBe(0);
      expect(stats.completionPercentage).toBe(100);
      expect(stats.byPriority).toEqual({ high: 0, medium: 0, low: 0, none: 2 });
      expect(stats.byCategory).toEqual({ trabajo: 0, personal: 0, estudios: 0, hogar: 0, none: 2 });
    });
  });

  describe("Distribución", () => {
    it("distribución de prioridades", () => {
      const todos = [
        makeTodo({ id: "1", priority: "high" }),
        makeTodo({ id: "2", priority: "medium" }),
        makeTodo({ id: "3", priority: "low" }),
        makeTodo({ id: "4", priority: null }),
      ];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.byPriority).toEqual({ high: 1, medium: 1, low: 1, none: 1 });
    });

    it("distribución de categorías", () => {
      const todos = [
        makeTodo({ id: "1", category: "trabajo" }),
        makeTodo({ id: "2", category: "personal" }),
        makeTodo({ id: "3", category: "estudios" }),
        makeTodo({ id: "4", category: "hogar" }),
        makeTodo({ id: "5", category: null }),
      ];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.byCategory).toEqual({ trabajo: 1, personal: 1, estudios: 1, hogar: 1, none: 1 });
    });
  });

  describe("Fechas", () => {
    it("tareas vencidas", () => {
      const todos = [makeTodo({ id: "1", deadline: "2026-12-21" })];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.overdue).toBe(1);
      expect(stats.dueToday).toBe(0);
      expect(stats.upcoming).toBe(0);
    });

    it("tareas que vencen hoy", () => {
      const todos = [makeTodo({ id: "1", deadline: "2026-12-22" })];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.overdue).toBe(0);
      expect(stats.dueToday).toBe(1);
      expect(stats.upcoming).toBe(0);
    });

    it("próximas a vencer", () => {
      const todos = [makeTodo({ id: "1", deadline: "2026-12-23" })];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.overdue).toBe(0);
      expect(stats.dueToday).toBe(0);
      expect(stats.upcoming).toBe(1);
    });

    it("tarea de hoy con hora límite pasada se cuenta como vencida", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-25T19:00:00"));
      const todos = [makeTodo({ id: "1", deadline: "2026-12-25", deadlineHour: "18:00" })];
      const stats = computeStats(todos, "2026-12-25");
      expect(stats.overdue).toBe(1);
      expect(stats.dueToday).toBe(0);
      expect(stats.upcoming).toBe(0);
    });

    it("tarea de hoy con hora límite futura se cuenta como que vence hoy", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-25T19:00:00"));
      const todos = [makeTodo({ id: "1", deadline: "2026-12-25", deadlineHour: "20:00" })];
      const stats = computeStats(todos, "2026-12-25");
      expect(stats.overdue).toBe(0);
      expect(stats.dueToday).toBe(1);
      expect(stats.upcoming).toBe(0);
    });

    it("tarea de hoy sin hora se cuenta como que vence hoy", () => {
      const todos = [makeTodo({ id: "1", deadline: "2026-12-25" })];
      const stats = computeStats(todos, "2026-12-25");
      expect(stats.overdue).toBe(0);
      expect(stats.dueToday).toBe(1);
      expect(stats.upcoming).toBe(0);
    });

    it("tareas completadas con fechas límite pasadas no cuentan como vencidas", () => {
      const todos = [makeTodo({ id: "1", completed: true, deadline: "2026-12-21" })];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.overdue).toBe(0);
      expect(stats.dueToday).toBe(0);
      expect(stats.upcoming).toBe(0);
    });
  });

  describe("Actividad de creación", () => {
    it("actividad de creación diaria", () => {
      const ts1 = Date.UTC(2026, 11, 20, 12, 0, 0);
      const ts2 = Date.UTC(2026, 11, 20, 18, 0, 0);
      const ts3 = Date.UTC(2026, 11, 21, 12, 0, 0);
      const todos = [
        makeTodo({ id: "1", createdAt: ts1 }),
        makeTodo({ id: "2", createdAt: ts2 }),
        makeTodo({ id: "3", createdAt: ts3 }),
      ];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.dailyCounts).toEqual([
        { day: dayKeyOf(ts1), count: 2 },
        { day: dayKeyOf(ts3), count: 1 },
      ]);
    });

    it("promedio de tareas por día activo", () => {
      const ts1 = Date.UTC(2026, 11, 20, 12, 0, 0);
      const ts2 = Date.UTC(2026, 11, 21, 12, 0, 0);
      const ts3 = Date.UTC(2026, 11, 21, 15, 0, 0);
      const todos = [
        makeTodo({ id: "1", createdAt: ts1 }),
        makeTodo({ id: "2", createdAt: ts2 }),
        makeTodo({ id: "3", createdAt: ts3 }),
      ];
      const stats = computeStats(todos, "2026-12-22");
      expect(stats.activeDays).toBe(2);
      expect(stats.totalCreated).toBe(3);
      expect(stats.averageCreatedPerActiveDay).toBe(1.5);
    });
  });
});

describe("computeStats — cobertura adicional", () => {
  it("dailyCounts con fechas de creación desordenadas", () => {
    const tsLate = Date.UTC(2026, 11, 21, 12, 0, 0);
    const tsEarly = Date.UTC(2026, 11, 20, 12, 0, 0);
    const todos = [
      makeTodo({ id: "1", createdAt: tsLate }),
      makeTodo({ id: "2", createdAt: tsEarly }),
    ];
    const stats = computeStats(todos, "2026-12-22");
    expect(stats.dailyCounts).toEqual([
      { day: dayKeyOf(tsEarly), count: 1 },
      { day: dayKeyOf(tsLate), count: 1 },
    ]);
  });

  it("agrupación entre meses y años", () => {
    const tsDec31 = Date.UTC(2025, 11, 31, 12, 0, 0);
    const tsJan1 = Date.UTC(2026, 0, 1, 12, 0, 0);
    const tsJan2 = Date.UTC(2026, 0, 2, 12, 0, 0);
    const todos = [
      makeTodo({ id: "1", createdAt: tsJan2 }),
      makeTodo({ id: "2", createdAt: tsDec31 }),
      makeTodo({ id: "3", createdAt: tsJan1 }),
    ];
    const stats = computeStats(todos, "2026-12-22");
    expect(stats.dailyCounts).toEqual([
      { day: dayKeyOf(tsDec31), count: 1 },
      { day: dayKeyOf(tsJan1), count: 1 },
      { day: dayKeyOf(tsJan2), count: 1 },
    ]);
  });

  it("tarea completada cuya fecha límite coincide con hoy no cuenta como vencida hoy", () => {
    const todos = [makeTodo({ id: "1", completed: true, deadline: "2026-12-22" })];
    const stats = computeStats(todos, "2026-12-22");
    expect(stats.overdue).toBe(0);
    expect(stats.dueToday).toBe(0);
    expect(stats.upcoming).toBe(0);
  });

  it("tarea con deadline null no aporta a las métricas de fecha", () => {
    const todos = [makeTodo({ id: "1", deadline: null })];
    const stats = computeStats(todos, "2026-12-22");
    expect(stats.overdue).toBe(0);
    expect(stats.dueToday).toBe(0);
    expect(stats.upcoming).toBe(0);
  });

  it("mezcla de tareas vencidas, que vencen hoy, próximas, sin fecha y completadas", () => {
    const todos = [
      makeTodo({ id: "1", deadline: "2026-12-21" }),
      makeTodo({ id: "2", deadline: "2026-12-22" }),
      makeTodo({ id: "3", deadline: "2026-12-23" }),
      makeTodo({ id: "4", deadline: null }),
      makeTodo({ id: "5", completed: true, deadline: "2026-12-21" }),
    ];
    const stats = computeStats(todos, "2026-12-22");
    expect(stats.overdue).toBe(1);
    expect(stats.dueToday).toBe(1);
    expect(stats.upcoming).toBe(1);
  });

  it("today por defecto usa la fecha local", () => {
    const today = todayKey();
    const todos = [
      makeTodo({ id: "1", deadline: today }),
      makeTodo({ id: "2", deadline: "2000-01-01" }),
    ];
    const stats = computeStats(todos);
    expect(stats.dueToday).toBe(1);
    expect(stats.overdue).toBe(1);
    expect(stats.upcoming).toBe(0);
  });
});

describe("computeStats con useTodos (recalculo, filtros, no mutacion)", () => {
  it("recálculo al crear tareas", () => {
    const { result } = renderHook(() => useTodos());
    let stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.total).toBe(0);
    act(() => {
      result.current.addTodo("Task 1");
    });
    stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.total).toBe(1);
  });

  it("recálculo al completar tareas", () => {
    const { result } = renderHook(() => useTodos());
    act(() => {
      result.current.addTodo("Task 1");
    });
    const id = result.current.todos[0].id;
    let stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.completed).toBe(0);
    act(() => {
      result.current.toggleTodo(id);
    });
    stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.completed).toBe(1);
    expect(stats.pending).toBe(0);
  });

  it("recálculo al eliminar tareas", () => {
    const { result } = renderHook(() => useTodos());
    act(() => {
      result.current.addTodo("Task 1");
    });
    const id = result.current.todos[0].id;
    act(() => {
      result.current.removeTodo(id);
    });
    const stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.total).toBe(0);
  });

  it("independencia de los filtros", () => {
    const { result } = renderHook(() => useTodos());
    act(() => {
      result.current.addTodo("Task 1");
    });
    act(() => {
      result.current.addTodo("Task 2");
    });
    const before = computeStats(result.current.todos, "2026-12-22");
    act(() => {
      result.current.setFilter("active");
      result.current.setSearchQuery("zzz");
      result.current.setSortMode("recent");
    });
    const after = computeStats(result.current.todos, "2026-12-22");
    expect(after).toEqual(before);
  });

  it("no mutación del array original", () => {
    const input: Todo[] = [makeTodo({ id: "1" })];
    const snapshot = input.map((t) => ({ ...t }));
    const ref = input;
    computeStats(input, "2026-12-22");
    expect(input).toBe(ref);
    expect(input).toEqual(snapshot);
  });

  it("recálculo al cambiar la prioridad", () => {
    const { result } = renderHook(() => useTodos());
    act(() => {
      result.current.addTodo("Task 1");
    });
    let stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.byPriority).toEqual({ high: 0, medium: 0, low: 0, none: 1 });
    const id = result.current.todos[0].id;
    act(() => {
      result.current.setTodoPriority(id, "high");
    });
    stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.byPriority).toEqual({ high: 1, medium: 0, low: 0, none: 0 });
  });

  it("recálculo al cambiar la categoría", () => {
    const { result } = renderHook(() => useTodos());
    act(() => {
      result.current.addTodo("Task 1");
    });
    let stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.byCategory).toEqual({ trabajo: 0, personal: 0, estudios: 0, hogar: 0, none: 1 });
    const id = result.current.todos[0].id;
    act(() => {
      result.current.setCategory(id, "trabajo");
    });
    stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.byCategory).toEqual({ trabajo: 1, personal: 0, estudios: 0, hogar: 0, none: 0 });
  });

  it("recálculo al asignar una fecha límite pasada", () => {
    const { result } = renderHook(() => useTodos());
    act(() => {
      result.current.addTodo("Task 1");
    });
    let stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.overdue).toBe(0);
    const id = result.current.todos[0].id;
    act(() => {
      result.current.setDeadline(id, "2026-12-21");
    });
    stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.overdue).toBe(1);
    expect(stats.dueToday).toBe(0);
    expect(stats.upcoming).toBe(0);
  });

  it("recálculo al asignar una fecha límite futura", () => {
    const { result } = renderHook(() => useTodos());
    act(() => {
      result.current.addTodo("Task 1");
    });
    let stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.upcoming).toBe(0);
    const id = result.current.todos[0].id;
    act(() => {
      result.current.setDeadline(id, "2026-12-23");
    });
    stats = computeStats(result.current.todos, "2026-12-22");
    expect(stats.upcoming).toBe(1);
    expect(stats.overdue).toBe(0);
    expect(stats.dueToday).toBe(0);
  });
});
