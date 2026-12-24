import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { TodoForm } from "./TodoForm";
import { TodoItem } from "./TodoItem";
import { isTaskOverdue, formatDeadline } from "./TodoItem";
import type { Todo } from "../types/todo";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const baseTodo: Todo = {
  id: "todo-1",
  text: "Task 1",
  completed: false,
  createdAt: 1000,
  priority: null,
  deadline: null,
  category: null,
};

describe("Fechas límite en formulario y tarjetas", () => {
  it("El formulario tiene un input type=date para la fecha límite", () => {
    render(<TodoForm addTodo={vi.fn()} />);
    const dateInput = screen.getByLabelText("Fecha límite");
    expect(dateInput).toHaveAttribute("type", "date");
  });

  it("Se crea una tarea con la fecha límite seleccionada", () => {
    const addTodo = vi.fn();
    render(<TodoForm addTodo={addTodo} />);
    const input = screen.getByLabelText("Nueva tarea");
    fireEvent.change(input, { target: { value: "Comprar leche" } });
    const dateInput = screen.getByLabelText("Fecha límite");
    fireEvent.change(dateInput, { target: { value: "2026-12-25" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    expect(addTodo).toHaveBeenCalledTimes(1);
    expect(addTodo).toHaveBeenCalledWith("Comprar leche", null, "2026-12-25", null, null);
  });

  it("La tarjeta muestra la fecha límite con formato DD/MM/YYYY", () => {
    render(
      <TodoItem
        todo={{ ...baseTodo, deadline: "2026-12-25" }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    expect(screen.getByText("Fecha límite: 25/12/2026")).toBeInTheDocument();
  });

  it("El input de fecha de la tarjeta permite modificar la fecha", () => {
    const setDeadline = vi.fn();
    const setCategory = vi.fn();
    render(
      <TodoItem
        todo={baseTodo}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={setDeadline}
        setCategory={setCategory}
      />
    );
    const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
    fireEvent.change(dateInput, { target: { value: "2026-12-25" } });
    expect(setDeadline).toHaveBeenCalledWith("todo-1", "2026-12-25");
  });

  it("El botón 'Quitar fecha' llama a setDeadline con null", () => {
    const setDeadline = vi.fn();
    const setCategory = vi.fn();
    render(
      <TodoItem
        todo={{ ...baseTodo, deadline: "2026-12-25" }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={setDeadline}
        setCategory={setCategory}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Quitar fecha" }));
    expect(setDeadline).toHaveBeenCalledWith("todo-1", null);
  });

  it("isTaskOverdue: tarea pendiente con fecha pasada es vencida", () => {
    const todo: Todo = { ...baseTodo, deadline: "2026-12-20" };
    expect(isTaskOverdue(todo, "2026-12-21")).toBe(true);
  });

  it("isTaskOverdue: tarea con fecha igual al día actual no está vencida", () => {
    const todo: Todo = { ...baseTodo, deadline: "2026-12-21" };
    expect(isTaskOverdue(todo, "2026-12-21")).toBe(false);
  });

  it("isTaskOverdue: tarea con fecha futura no está vencida", () => {
    const todo: Todo = { ...baseTodo, deadline: "2026-12-25" };
    expect(isTaskOverdue(todo, "2026-12-21")).toBe(false);
  });

  it("isTaskOverdue: tarea completada con fecha pasada no está vencida", () => {
    const todo: Todo = { ...baseTodo, deadline: "2026-12-20", completed: true };
    expect(isTaskOverdue(todo, "2026-12-21")).toBe(false);
  });

  it("isTaskOverdue: tarea sin fecha no está vencida", () => {
    const todo: Todo = { ...baseTodo };
    expect(isTaskOverdue(todo, "2026-12-21")).toBe(false);
  });

  it("formatDeadline formatea YYYY-MM-DD como DD/MM/YYYY", () => {
    expect(formatDeadline("2026-12-25")).toBe("25/12/2026");
  });

  it("Una tarea pendiente con fecha pasada muestra «Vencida»", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25"));
    render(
      <TodoItem
        todo={{ ...baseTodo, deadline: "2026-12-20" }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    expect(screen.getByText("Vencida")).toBeInTheDocument();
    expect(screen.getByText("Fecha límite: 20/12/2026")).toBeInTheDocument();
  });

  it("Una tarea completada con fecha pasada no muestra «Vencida»", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25"));
    render(
      <TodoItem
        todo={{ ...baseTodo, deadline: "2026-12-20", completed: true }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    expect(screen.queryByText("Vencida")).toBeNull();
  });

  it("Una tarea sin fecha no muestra «Fecha límite» ni el botón «Quitar fecha»", () => {
    render(
      <TodoItem
        todo={baseTodo}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    expect(screen.queryByText("Fecha límite")).toBeNull();
    expect(screen.queryByRole("button", { name: "Quitar fecha" })).toBeNull();
  });
});
