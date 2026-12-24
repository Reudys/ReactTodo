import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, cleanup, act, render, screen, fireEvent } from "@testing-library/react";
import { createElement } from "react";
import { useTodos } from "../hooks/useTodos";
import { TodoItem } from "../components/TodoItem";
import type { Priority, Category, Todo } from "../types/todo";

describe("useTodos", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe("A. Inicialización y validación", () => {
    it("A1: Almacenamiento vacío", () => {
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("empty");
      expect(result.current.todos).toEqual([]);
    });

    it("A2: Recuperación de estructura versionada válida", () => {
      const testTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: testTodos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("valid");
      expect(result.current.todos).toEqual(testTodos);
    });

    it("A3: JSON corrupto", () => {
      localStorage.clear();
      localStorage.setItem("todos-v1", "{invalid json");
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("invalid");
    });

    it("A4: Estructura incorrecta", () => {
      localStorage.clear();
      localStorage.setItem("todos-v1", JSON.stringify({ bad: "structure" }));
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("invalid");
    });

    it("A5: Versión incompatible", () => {
      localStorage.clear();
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 0, todos: [] }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("invalid");
    });

    it("A6: Array sin estructura versionada", () => {
      const testTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem("todos-v1", JSON.stringify(testTodos));
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("invalid");
      expect(result.current.todos).toEqual([]);
    });
  });

  describe("B. Operaciones CRUD", () => {
    it("B1: Crear tarea", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      expect(result.current.todos).toHaveLength(1);
      expect(result.current.todos[0].text).toBe("Task 1");
    });

    it("B2: Completar tarea", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.toggleTodo(id);
      });
      expect(result.current.todos[0].completed).toBe(true);
    });

    it("B3: Reactivar tarea", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.toggleTodo(id);
      });
      await act(async () => {
        result.current.toggleTodo(id);
      });
      expect(result.current.todos[0].completed).toBe(false);
    });

    it("B4: Toggle ID inexistente", () => {
      const seeded = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seeded }),
      );
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      result.current.toggleTodo("id-inexistente");
      expect(result.current.todos).toEqual(seeded);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });

    it("B5: Eliminar ID inexistente", () => {
      const seeded = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seeded }),
      );
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      result.current.removeTodo("id-inexistente");
      expect(result.current.todos).toEqual(seeded);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });
  });

  describe("F. Actualización de tareas", () => {
    it("F1: updateTodo actualiza el texto y aplica trim", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.updateTodo(id, "  Tarea editada  ");
      });
      expect(result.current.todos[0].text).toBe("Tarea editada");
    });

    it("F2: updateTodo conserva id, completed y createdAt", async () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Task 2", completed: true, createdAt: 2000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.updateTodo("1", "Task 1 editada");
      });
      expect(result.current.todos[0]).toEqual({
        id: "1",
        text: "Task 1 editada",
        completed: false,
        createdAt: 1000,
        priority: null,
        deadline: null,
        category: null,
      });
      expect(result.current.todos[1]).toEqual({
        id: "2",
        text: "Task 2",
        completed: true,
        createdAt: 2000,
        priority: null,
        deadline: null,
        category: null,
      });
    });

    it("F3: updateTodo con ID inexistente no cambia nada", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      result.current.updateTodo("id-inexistente", "Nueva tarea");
      expect(result.current.todos).toEqual(seededTodos);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });

    it("F4: updateTodo rechaza texto vacío", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      result.current.updateTodo("1", "");
      expect(result.current.todos).toEqual(seededTodos);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });

    it("F5: updateTodo rechaza texto de solo espacios", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      result.current.updateTodo("1", "   ");
      expect(result.current.todos).toEqual(seededTodos);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });

    it("F6: updateTodo persiste el cambio en localStorage", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.updateTodo(id, "Task editado");
      });
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(Array.isArray(data.todos)).toBe(true);
      expect(data.todos).toHaveLength(1);
      expect(data.todos[0].text).toBe("Task editado");
    });
  });

  describe("C. Filtros y contador", () => {
    const seededTodos = [
      { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      { id: "2", text: "Task 2", completed: true, createdAt: 2000, priority: null, deadline: null, category: null },
    ];

    beforeEach(() => {
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
    });

    it("C1: Mostrar todas las tareas", () => {
      const { result } = renderHook(() => useTodos());
      expect(result.current.visibleTodos).toHaveLength(2);
    });

    it("C2: pendingCount cuenta tareas sin completar", () => {
      const { result } = renderHook(() => useTodos());
      expect(result.current.pendingCount).toBe(1);
    });

    it("C3: Filtro active muestra solo pendientes", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.setFilter("active");
      });
      expect(result.current.visibleTodos).toHaveLength(1);
      expect(result.current.visibleTodos[0].id).toBe("1");
    });

    it("C4: Filtro completed muestra solo completadas", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.setFilter("completed");
      });
      expect(result.current.visibleTodos).toHaveLength(1);
      expect(result.current.visibleTodos[0].id).toBe("2");
    });
  });

  describe("D. Persistencia", () => {
    it("D1: Guardar con versión 1", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(Array.isArray(data.todos)).toBe(true);
      expect(data.todos).toHaveLength(1);
      expect(data.todos[0].text).toBe("Task 1");
    });

    it("D2: Recuperar después de desmontar/montar", async () => {
      const first = renderHook(() => useTodos());
      await act(async () => {
        first.result.current.addTodo("Task 1");
      });
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(data.todos).toHaveLength(1);
      expect(data.todos[0].text).toBe("Task 1");
      first.unmount();
      const second = renderHook(() => useTodos());
      expect(second.result.current.todos).toHaveLength(1);
      expect(second.result.current.todos[0].text).toBe("Task 1");
    });
  });

  describe("E. Manejo de errores", () => {
    it("E1: Error en getItem", () => {
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("getItem failed");
      });
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("unavailable");
      expect(result.current.todos).toEqual([]);
    });

    it("E2: Error en setItem", async () => {
      const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
      setItemSpy.mockImplementationOnce(() => {
        throw new Error("setItem failed");
      });
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      expect(result.current.todos).toHaveLength(1);
      expect(localStorage.getItem("todos-v1")).toBeNull();
      await act(async () => {
        result.current.addTodo("Task 2");
      });
      expect(result.current.todos).toHaveLength(2);
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(data.todos).toHaveLength(2);
    });

    it("F6: updateTodo conserva la hora límite", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2026-12-25", "18:00");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.updateTodo(id, "Nueva descripción");
      });
      expect(result.current.todos[0].text).toBe("Nueva descripción");
      expect(result.current.todos[0].deadline).toBe("2026-12-25");
      expect(result.current.todos[0].deadlineHour).toBe("18:00");
    });
  });

  describe("G. Prioridades", () => {
    it("G1: Carga correctamente tareas antiguas sin priority y las normaliza a null", () => {
      const oldTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000 },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: oldTodos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("valid");
      expect(result.current.todos).toEqual([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ]);
    });

    it("G2: Carga correctamente tareas con priority null", () => {
      const todos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("valid");
      expect(result.current.todos[0].priority).toBe(null);
    });

    it("G3: Carga correctamente cada uno de los tres niveles", () => {
      const todos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: "low" },
        { id: "2", text: "Task 2", completed: false, createdAt: 2000, priority: "medium" },
        { id: "3", text: "Task 3", completed: false, createdAt: 3000, priority: "high" },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("valid");
      expect(result.current.todos.map((t) => t.priority)).toEqual(["low", "medium", "high"]);
    });

    it("G4: Rechaza prioridades inválidas durante la lectura", () => {
      const todos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: "urgent" },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("invalid");
      expect(result.current.todos).toEqual([]);
    });

    it("G5: Crear una tarea sin prioridad explícita", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      expect(result.current.todos[0].priority).toBe(null);
    });

    it("G6: Crear una tarea con prioridad alta", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", "high");
      });
      expect(result.current.todos[0].priority).toBe("high");
    });

    it("G7: Rechaza una prioridad inválida al crear", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", "urgent" as unknown as Priority);
      });
      expect(result.current.todos).toEqual([]);
    });

    it("G8: Cambiar la prioridad de una tarea", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", "low");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setTodoPriority(id, "high");
      });
      expect(result.current.todos[0].priority).toBe("high");
    });

    it("G9: No modificar tareas con ID inexistente", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      result.current.setTodoPriority("id-inexistente", "low");
      expect(result.current.todos).toEqual(seededTodos);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });

    it("G10: Rechazar una prioridad inválida al actualizar", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      result.current.setTodoPriority("1", "urgent" as unknown as Priority);
      expect(result.current.todos).toEqual(seededTodos);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });

    it("G11: Conservar los demás campos al cambiar prioridad", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null);
      });
      const before = result.current.todos[0];
      const id = before.id;
      await act(async () => {
        result.current.setTodoPriority(id, "medium");
      });
      expect(result.current.todos[0]).toEqual({ ...before, priority: "medium" });
    });

    it("G12: Conservar prioridad al editar el texto", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", "high");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.updateTodo(id, "Nueva descripción");
      });
      expect(result.current.todos[0].priority).toBe("high");
      expect(result.current.todos[0].text).toBe("Nueva descripción");
    });

    it("G13: Conservar prioridad al completar y deshacer", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", "low");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.toggleTodo(id);
      });
      expect(result.current.todos[0].priority).toBe("low");
      await act(async () => {
        result.current.toggleTodo(id);
      });
      expect(result.current.todos[0].priority).toBe("low");
    });

    it("G14: Persistir los cambios de prioridad en localStorage", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null);
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setTodoPriority(id, "high");
      });
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(data.todos[0].priority).toBe("high");
    });
  });

  describe("H. Fechas límite", () => {
    it("H1: Crear una tarea con fecha límite", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2026-12-25");
      });
      expect(result.current.todos[0].deadline).toBe("2026-12-25");
    });

    it("H2: Crear una tarea sin fecha límite", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      expect(result.current.todos[0].deadline).toBe(null);
    });

    it("H3: Modificar una fecha", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null);
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setDeadline(id, "2026-12-25");
      });
      expect(result.current.todos[0].deadline).toBe("2026-12-25");
    });

    it("H4: Quitar una fecha", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2026-12-25");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setDeadline(id, null);
      });
      expect(result.current.todos[0].deadline).toBe(null);
    });

    it("H5: Persistir una fecha en localStorage", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2026-12-25");
      });
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(data.todos[0].deadline).toBe("2026-12-25");
    });

    it("H6: Normalizar tareas antiguas sin fecha", () => {
      const oldTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: oldTodos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("valid");
      expect(result.current.todos[0].deadline).toBe(null);
    });

    it("H7: Rechaza formatos incorrectos al crear", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "31/12/2026");
      });
      expect(result.current.todos).toEqual([]);
    });

    it("H8: Rechaza fechas inexistentes al crear", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2027-02-30");
      });
      expect(result.current.todos).toEqual([]);
    });

    it("H9: Rechazar un formato incorrecto en setDeadline", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const { result } = renderHook(() => useTodos());
      result.current.setDeadline("1", "31/12/2026");
      expect(result.current.todos).toEqual(seededTodos);
    });

    it("H10: Rechazar una fecha inexistente en setDeadline", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const { result } = renderHook(() => useTodos());
      result.current.setDeadline("1", "2027-02-30");
      expect(result.current.todos).toEqual(seededTodos);
    });

    it("H11: Carga una tarea con deadline inválido y marca storageStatus 'invalid'", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: "31/12/2026" },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("invalid");
      expect(result.current.todos).toEqual([]);
    });
    it("H12: Crear una tarea con fecha y hora límite", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2026-12-25", "18:00");
      });
      expect(result.current.todos[0].deadline).toBe("2026-12-25");
      expect(result.current.todos[0].deadlineHour).toBe("18:00");
    });

    it("H13: Modificar la hora límite de una tarea existente", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2026-12-25");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setDeadlineHour(id, "18:00");
      });
      expect(result.current.todos[0].deadlineHour).toBe("18:00");
    });

    it("H14: Quitar la fecha también quita la hora límite", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2026-12-25", "18:00");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setDeadline(id, null);
      });
      expect(result.current.todos[0].deadline).toBe(null);
      expect(result.current.todos[0].deadlineHour).toBe(null);
    });

    it("H15: Persistir la hora límite en localStorage", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2026-12-25", "18:00");
      });
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(data.todos[0].deadlineHour).toBe("18:00");
    });

    it("H16: Rechazar un formato incorrecto en setDeadlineHour", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const { result } = renderHook(() => useTodos());
      result.current.setDeadlineHour("1", "25:00");
      expect(result.current.todos).toEqual(seededTodos);
    });

    it("H17: Carga una tarea antigua sin hora", () => {
      const oldTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: "2026-12-25", category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: oldTodos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("valid");
      expect(result.current.todos[0].deadlineHour).toBeUndefined();
    });

    it("H18: Rechazar una hora sin fecha", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, "18:00");
      });
      expect(result.current.todos).toEqual([]);
    });

    it("H14a: Cambiar la fecha conserva la hora", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, "2026-12-25", "18:00");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setDeadline(id, "2026-12-26");
      });
      expect(result.current.todos[0].deadline).toBe("2026-12-26");
      expect(result.current.todos[0].deadlineHour).toBe("18:00");
    });

    it("H19: Carga una tarea con deadlineHour desde localStorage", () => {
      const storedTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: "2026-12-25", deadlineHour: "18:00", category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: storedTodos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("valid");
      expect(result.current.todos[0].deadlineHour).toBe("18:00");
    });

    it("H20: Carga una tarea con deadlineHour inválida marca storageStatus 'invalid'", () => {
      const storedTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: "2026-12-25", deadlineHour: "25:00", category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: storedTodos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("invalid");
      expect(result.current.todos).toEqual([]);
    });
  });

  describe("I. Eliminación", () => {
    it("I1: Eliminar una tarea existente la quita de todos y de localStorage", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.removeTodo(id);
      });
      expect(result.current.todos).toEqual([]);
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(data.todos).toEqual([]);
    });
  });

  describe("J. Categorías", () => {
    it("J1: Crear una tarea con categoría", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, null, "trabajo");
      });
      expect(result.current.todos[0].category).toBe("trabajo");
    });

    it("J2: Crear una tarea sin categoría", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1");
      });
      expect(result.current.todos[0].category).toBe(null);
    });

    it("J3: Modificar la categoría de una tarea", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, null, "trabajo");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setCategory(id, "personal");
      });
      expect(result.current.todos[0].category).toBe("personal");
    });

    it("J4: Asignar null a la categoría", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, null, "hogar");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setCategory(id, null);
      });
      expect(result.current.todos[0].category).toBe(null);
    });

    it("J5: Rechazar una categoría inválida al crear", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, null, "foo" as unknown as Category);
      });
      expect(result.current.todos).toEqual([]);
    });

    it("J6: Rechazar una categoría inválida en setCategory", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const { result } = renderHook(() => useTodos());
      result.current.setCategory("1", "foo" as unknown as Category);
      expect(result.current.todos).toEqual(seededTodos);
    });

    it("J7: Persistir la categoría en localStorage", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, null, "estudios");
      });
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(data.todos[0].category).toBe("estudios");
    });

    it("J8: Normalizar tareas antiguas sin categoría", () => {
      const oldTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000 },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: oldTodos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("valid");
      expect(result.current.todos[0].category).toBe(null);
    });

    it("J9: Carga una tarea con categoría inválida y marca storageStatus 'invalid'", () => {
      const seededTodos = [
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: "foo" },
      ];
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos: seededTodos }),
      );
      const { result } = renderHook(() => useTodos());
      expect(result.current.storageStatus).toBe("invalid");
      expect(result.current.todos).toEqual([]);
    });

    it("J10: Filtrar por categoría Trabajo", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, null, "trabajo");
      });
      await act(async () => {
        result.current.addTodo("Task 2", null, null, null, "personal");
      });
      await act(async () => {
        result.current.setCategoryFilter("trabajo");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1"]);
    });

    it("J11: Filtro de todas las categorías muestra todas", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, null, "trabajo");
      });
      await act(async () => {
        result.current.addTodo("Task 2", null, null, null, "personal");
      });
      expect(result.current.categoryFilter).toBe("all");
      expect(result.current.visibleTodos).toHaveLength(2);
    });

    it("J12: Combinación con filtro de estado Pendientes + categoría Trabajo", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, null, "trabajo");
      });
      await act(async () => {
        result.current.toggleTodo(result.current.todos[0].id);
      });
      await act(async () => {
        result.current.addTodo("Task 2", null, null, null, "trabajo");
      });
      await act(async () => {
        result.current.setCategoryFilter("trabajo");
        result.current.setFilter("active");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 2"]);
    });

    it("J13: Conservación de texto, prioridad y deadline al cambiar categoría", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", "high", "2026-12-25", null, "trabajo");
      });
      const id = result.current.todos[0].id;
      await act(async () => {
        result.current.setCategory(id, "hogar");
      });
      expect(result.current.todos[0].text).toBe("Task 1");
      expect(result.current.todos[0].priority).toBe("high");
      expect(result.current.todos[0].deadline).toBe("2026-12-25");
      expect(result.current.todos[0].category).toBe("hogar");
    });

    it("J14: Filtrar por cada categoría", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("T1", null, null, null, "trabajo");
        result.current.addTodo("T2", null, null, null, "personal");
        result.current.addTodo("T3", null, null, null, "estudios");
        result.current.addTodo("T4", null, null, null, "hogar");
      });
      const expected: Record<string, string[]> = {
        trabajo: ["T1"],
        personal: ["T2"],
        estudios: ["T3"],
        hogar: ["T4"],
      };
      for (const cat of ["trabajo", "personal", "estudios", "hogar"] as const) {
        await act(async () => {
          result.current.setCategoryFilter(cat);
        });
        expect(result.current.visibleTodos.map((t) => t.text)).toEqual(expected[cat]);
      }
    });

    it("J15: Combinación con filtro de estado Completadas + categoría Trabajo", async () => {
      const { result } = renderHook(() => useTodos());
      await act(async () => {
        result.current.addTodo("Task 1", null, null, null, "trabajo");
      });
      await act(async () => {
        result.current.toggleTodo(result.current.todos[0].id);
      });
      await act(async () => {
        result.current.addTodo("Task 2", null, null, null, "trabajo");
      });
      await act(async () => {
        result.current.setCategoryFilter("trabajo");
        result.current.setFilter("completed");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1"]);
    });
  });

  describe("K. Búsqueda y ordenamiento", () => {
    const seedTodos = (todos: Array<Record<string, unknown>>) => {
      localStorage.setItem(
        "todos-v1",
        JSON.stringify({ version: 1, todos }),
      );
    };

    it("K1: Búsqueda exacta (case-insensitive) encuentra la tarea", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSearchQuery("task 1");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1"]);
    });

    it("K2: Búsqueda parcial encuentra coincidencias", () => {
      seedTodos([
        { id: "1", text: "Comprar leche", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Comprar pan", completed: false, createdAt: 2000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSearchQuery("leche");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Comprar leche"]);
    });

    it("K3: Búsqueda no distingue mayúsculas/minúsculas", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSearchQuery("TASK 1");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1"]);
    });

    it("K4: Consulta vacía no filtra", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Task 2", completed: false, createdAt: 2000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1", "Task 2"]);
    });

    it("K5: Ausencia de resultados", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSearchQuery("zzz");
      });
      expect(result.current.visibleTodos).toEqual([]);
    });

    it("K6: Orden original conserva el orden de state.todos", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Task 2", completed: false, createdAt: 2000, priority: null, deadline: null, category: null },
        { id: "3", text: "Task 3", completed: false, createdAt: 3000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1", "Task 2", "Task 3"]);
    });

    it("K7: recent ordena por createdAt descendente", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Task 2", completed: false, createdAt: 2000, priority: null, deadline: null, category: null },
        { id: "3", text: "Task 3", completed: false, createdAt: 3000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSortMode("recent");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 3", "Task 2", "Task 1"]);
    });

    it("K8: oldest ordena por createdAt ascendente", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Task 2", completed: false, createdAt: 2000, priority: null, deadline: null, category: null },
        { id: "3", text: "Task 3", completed: false, createdAt: 3000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSortMode("oldest");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1", "Task 2", "Task 3"]);
    });

    it("K9: deadline_asc ordena por fecha límite próxima y sin fecha al final", () => {
      seedTodos([
        { id: "1", text: "Con fecha lejana", completed: false, createdAt: 1000, priority: null, deadline: "2026-12-25", category: null },
        { id: "2", text: "Con fecha próxima", completed: false, createdAt: 2000, priority: null, deadline: "2026-12-20", category: null },
        { id: "3", text: "Sin fecha", completed: false, createdAt: 3000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSortMode("deadline_asc");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Con fecha próxima", "Con fecha lejana", "Sin fecha"]);
    });

    it("K10: deadline_desc ordena por fecha límite más lejana primero y sin fecha al final", () => {
      seedTodos([
        { id: "1", text: "Con fecha lejana", completed: false, createdAt: 1000, priority: null, deadline: "2026-12-25", category: null },
        { id: "2", text: "Con fecha próxima", completed: false, createdAt: 2000, priority: null, deadline: "2026-12-20", category: null },
        { id: "3", text: "Sin fecha", completed: false, createdAt: 3000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSortMode("deadline_desc");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Con fecha lejana", "Con fecha próxima", "Sin fecha"]);
    });

    it("K11: priority ordena alta > media > baja > sin prioridad", () => {
      seedTodos([
        { id: "1", text: "Sin prioridad", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Baja", completed: false, createdAt: 2000, priority: "low", deadline: null, category: null },
        { id: "3", text: "Media", completed: false, createdAt: 3000, priority: "medium", deadline: null, category: null },
        { id: "4", text: "Alta", completed: false, createdAt: 4000, priority: "high", deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSortMode("priority");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Alta", "Media", "Baja", "Sin prioridad"]);
    });

    it("K12: Aplicar un ordenamiento no modifica el array original state.todos", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Task 2", completed: false, createdAt: 2000, priority: null, deadline: null, category: null },
        { id: "3", text: "Task 3", completed: false, createdAt: 3000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      const originalOrder = result.current.todos.map((t) => t.id);
      act(() => {
        result.current.setSortMode("recent");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 3", "Task 2", "Task 1"]);
      expect(result.current.todos.map((t) => t.id)).toEqual(originalOrder);
    });

    it("K13: Tareas con la misma fecha límite conservan su orden original", () => {
      seedTodos([
        { id: "1", text: "Tarea A", completed: false, createdAt: 1000, priority: null, deadline: "2026-12-25", category: null },
        { id: "2", text: "Tarea B", completed: false, createdAt: 2000, priority: null, deadline: "2026-12-25", category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSortMode("deadline_asc");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Tarea A", "Tarea B"]);
    });

    it("K14: Tareas con la misma prioridad conservan su orden original", () => {
      seedTodos([
        { id: "1", text: "Tarea A", completed: false, createdAt: 1000, priority: "low", deadline: null, category: null },
        { id: "2", text: "Tarea B", completed: false, createdAt: 2000, priority: "low", deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSortMode("priority");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Tarea A", "Tarea B"]);
    });

    it("K15: Búsqueda + filtro de estado (Pendientes)", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Task 2", completed: true, createdAt: 2000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSearchQuery("Task");
        result.current.setFilter("active");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1"]);
    });

    it("K16: Búsqueda + filtro de categoría", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: "trabajo" },
        { id: "2", text: "Task 2", completed: false, createdAt: 2000, priority: null, deadline: null, category: "personal" },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSearchQuery("Task");
        result.current.setCategoryFilter("trabajo");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1"]);
    });

    it("K17: Combinación de búsqueda, filtro de estado, filtro de categoría y ordenamiento", () => {
      seedTodos([
        { id: "1", text: "Task 1", completed: false, createdAt: 3000, priority: null, deadline: null, category: "trabajo" },
        { id: "2", text: "Task 2", completed: true, createdAt: 2000, priority: null, deadline: null, category: "trabajo" },
        { id: "3", text: "Task 3", completed: false, createdAt: 1000, priority: null, deadline: null, category: "personal" },
      ]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.setSearchQuery("Task");
        result.current.setFilter("active");
        result.current.setCategoryFilter("trabajo");
        result.current.setSortMode("recent");
      });
      expect(result.current.visibleTodos.map((t) => t.text)).toEqual(["Task 1"]);
    });
  });

  describe("L. Guardado completo de tareas (saveTodo)", () => {
    const baseTodo: Todo = {
      id: "1",
      text: "Task 1",
      completed: false,
      createdAt: 1000,
      priority: null,
      deadline: null,
      category: null,
    };

    const seedStorage = (todos: Todo[]) => {
      localStorage.setItem("todos-v1", JSON.stringify({ version: 1, todos }));
    };

    it("L1: saveTodo actualiza los campos editables y conserva id, createdAt y completed", () => {
      seedStorage([{ ...baseTodo, completed: true }]);
      const { result } = renderHook(() => useTodos());
      let ok: boolean | undefined;
      act(() => {
        ok = result.current.saveTodo("1", {
          id: "1",
          text: "Task 1 editada",
          completed: false,
          createdAt: 999,
          priority: "high",
          deadline: "2026-12-25",
          deadlineHour: "18:00",
          category: "trabajo",
        });
      });
      expect(ok).toBe(true);
      expect(result.current.todos[0]).toEqual({
        id: "1",
        text: "Task 1 editada",
        completed: true,
        createdAt: 1000,
        priority: "high",
        deadline: "2026-12-25",
        deadlineHour: "18:00",
        category: "trabajo",
      });
    });

    it("L2: saveTodo no modifica las demás tareas", () => {
      seedStorage([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
        { id: "2", text: "Task 2", completed: false, createdAt: 2000, priority: "low", deadline: null, category: "personal" },
      ]);
      const { result } = renderHook(() => useTodos());
      let ok: boolean | undefined;
      act(() => {
        ok = result.current.saveTodo("1", { ...baseTodo, text: "Task 1 editada" });
      });
      expect(ok).toBe(true);
      expect(result.current.todos[0]).toEqual({
        id: "1",
        text: "Task 1 editada",
        completed: false,
        createdAt: 1000,
        priority: null,
        deadline: null,
        deadlineHour: null,
        category: null,
      });
      expect(result.current.todos[1]).toEqual({
        id: "2",
        text: "Task 2",
        completed: false,
        createdAt: 2000,
        priority: "low",
        deadline: null,
        category: "personal",
      });
    });

    it("L3: Los cambios terminan persistidos en localStorage", () => {
      seedStorage([baseTodo]);
      const { result } = renderHook(() => useTodos());
      act(() => {
        result.current.saveTodo("1", { ...baseTodo, text: "Task 1 editada" });
      });
      const raw = localStorage.getItem("todos-v1");
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw as string);
      expect(data.version).toBe(1);
      expect(data.todos).toHaveLength(1);
      expect(data.todos[0]).toEqual({
        id: "1",
        text: "Task 1 editada",
        completed: false,
        createdAt: 1000,
        priority: null,
        deadline: null,
        deadlineHour: null,
        category: null,
      });
    });

    it("L4: Un borrador inválido no modifica el estado ni produce escrituras", () => {
      seedStorage([baseTodo]);
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      const invalidDrafts: Todo[] = [
        { ...baseTodo, text: "   " },
        { ...baseTodo, priority: "urgent" as unknown as Priority },
        { ...baseTodo, category: "invalid" as unknown as Category },
        { ...baseTodo, deadline: "2026-13-01" },
        { ...baseTodo, deadline: null, deadlineHour: "18:00" },
        { ...baseTodo, deadline: "2026-12-25", deadlineHour: "25:00" },
      ];
      for (const draft of invalidDrafts) {
        let ok: boolean | undefined;
        act(() => {
          ok = result.current.saveTodo("1", draft);
        });
        expect(ok).toBe(false);
      }
      expect(result.current.todos).toEqual([baseTodo]);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });

    it("L5: Un ID inexistente no modifica el estado ni produce escrituras", () => {
      seedStorage([baseTodo]);
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      let ok: boolean | undefined;
      act(() => {
        ok = result.current.saveTodo("id-inexistente", { ...baseTodo, text: "Cualquier texto" });
      });
      expect(ok).toBe(false);
      expect(result.current.todos).toEqual([baseTodo]);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });

    it("L6: Una tarea antigua sin deadlineHour puede guardarse", () => {
      seedStorage([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: null, category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      let ok: boolean | undefined;
      act(() => {
        ok = result.current.saveTodo("1", {
          id: "1",
          text: "Task 1",
          completed: false,
          createdAt: 1000,
          priority: null,
          deadline: null,
          category: null,
        });
      });
      expect(ok).toBe(true);
      expect(result.current.todos[0]).toEqual({
        id: "1",
        text: "Task 1",
        completed: false,
        createdAt: 1000,
        priority: null,
        deadline: null,
        deadlineHour: null,
        category: null,
      });
    });

    it("L7: Una tarea con fecha y deadlineHour ausente también puede guardarse", () => {
      seedStorage([
        { id: "1", text: "Task 1", completed: false, createdAt: 1000, priority: null, deadline: "2026-12-25", category: null },
      ]);
      const { result } = renderHook(() => useTodos());
      let ok: boolean | undefined;
      act(() => {
        ok = result.current.saveTodo("1", {
          id: "1",
          text: "Task 1",
          completed: false,
          createdAt: 1000,
          priority: null,
          deadline: "2026-12-25",
          category: null,
        });
      });
      expect(ok).toBe(true);
      expect(result.current.todos[0]).toEqual({
        id: "1",
        text: "Task 1",
        completed: false,
        createdAt: 1000,
        priority: null,
        deadline: "2026-12-25",
        deadlineHour: null,
        category: null,
      });
    });
  });

  describe("M. Integración con TodoItem usando el hook real", () => {
    it("M1: Editar y cancelar no modifica el estado ni genera escrituras en localStorage", () => {
      const seedTodo: Todo = {
        id: "1",
        text: "Task 1",
        completed: false,
        createdAt: 1000,
        priority: null,
        deadline: null,
        category: null,
      };
      localStorage.setItem("todos-v1", JSON.stringify({ version: 1, todos: [seedTodo] }));
      const original = localStorage.getItem("todos-v1");
      const { result } = renderHook(() => useTodos());
      const todo = result.current.todos[0];
      render(
        createElement(TodoItem, {
          todo,
          toggleTodo: result.current.toggleTodo,
          removeTodo: result.current.removeTodo,
          saveTodo: result.current.saveTodo,
        })
      );
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(input, { target: { value: "Texto modificado" } });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(screen.getByText("Task 1")).toBeTruthy();
      expect(screen.queryByLabelText("Editar texto de la tarea")).toBeNull();
      expect(result.current.todos).toEqual([seedTodo]);
      expect(localStorage.getItem("todos-v1")).toBe(original);
    });
  });
});
