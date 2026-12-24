import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { TodoForm } from "./TodoForm";
import { TodoItem } from "./TodoItem";
import type { Todo } from "../types/todo";

afterEach(cleanup);

const baseTodo: Todo = {
  id: "todo-1",
  text: "Task 1",
  completed: false,
  createdAt: 1000,
  priority: null,
  deadline: null,
  category: null,
};

describe("Prioridades en formulario y tarjetas", () => {
  it("El selector del formulario comienza en sin prioridad", () => {
    render(<TodoForm addTodo={vi.fn()} />);
    const select = screen.getByLabelText("Prioridad");
    expect(select).toHaveValue("");
    expect(screen.getByText("Sin prioridad")).toBeInTheDocument();
  });

  it("Se crea una tarea con la prioridad seleccionada", () => {
    const addTodo = vi.fn();
    render(<TodoForm addTodo={addTodo} />);
    const input = screen.getByLabelText("Nueva tarea");
    fireEvent.change(input, { target: { value: "Comprar leche" } });
    const select = screen.getByLabelText("Prioridad");
    fireEvent.change(select, { target: { value: "high" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    expect(addTodo).toHaveBeenCalledTimes(1);
    expect(addTodo).toHaveBeenCalledWith("Comprar leche", "high", null, null, null);
  });

  it("El indicador visual corresponde al nivel asignado (baja)", () => {
    render(
      <TodoItem
        todo={{ ...baseTodo, priority: "low" }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    expect(screen.getByText("Baja", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
  });

  it("El indicador visual corresponde al nivel asignado (media)", () => {
    render(
      <TodoItem
        todo={{ ...baseTodo, priority: "medium" }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    expect(screen.getByText("Media", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
  });

  it("El indicador visual muestra 'Sin prioridad' cuando priority es null", () => {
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
    expect(screen.getByText("Sin prioridad", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
  });

  it("El indicador visual corresponde al nivel asignado (alta)", () => {
    render(
      <TodoItem
        todo={{ ...baseTodo, priority: "high" }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    expect(screen.getByText("Alta", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
  });

  it("Cambiar la prioridad de una tarea existente a null", () => {
    const setTodoPriority = vi.fn();
    render(
      <TodoItem
        todo={{ ...baseTodo, priority: "high" }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={setTodoPriority}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    const select = screen.getByLabelText("Prioridad de la tarea: Task 1");
    fireEvent.change(select, { target: { value: "" } });
    expect(setTodoPriority).toHaveBeenCalledWith("todo-1", null);
  });

  it("El control de la tarjeta permite modificar la prioridad", () => {
    const setTodoPriority = vi.fn();
    render(
      <TodoItem
        todo={baseTodo}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={setTodoPriority}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    const select = screen.getByLabelText("Prioridad de la tarea: Task 1");
    fireEvent.change(select, { target: { value: "high" } });
    expect(setTodoPriority).toHaveBeenCalledWith("todo-1", "high");
  });
});
