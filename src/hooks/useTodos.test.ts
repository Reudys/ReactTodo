import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, cleanup, act } from "@testing-library/react";
import { useTodos } from "../hooks/useTodos";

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
        { id: "1", text: "Task 1", completed: false, createdAt: 1000 },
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
        { id: "1", text: "Task 1", completed: false, createdAt: 1000 },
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
        { id: "1", text: "Task 1", completed: false, createdAt: 1000 },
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
        { id: "1", text: "Task 1", completed: false, createdAt: 1000 },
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

  describe("C. Filtros y contador", () => {
    const seededTodos = [
      { id: "1", text: "Task 1", completed: false, createdAt: 1000 },
      { id: "2", text: "Task 2", completed: true, createdAt: 2000 },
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
  });
});
