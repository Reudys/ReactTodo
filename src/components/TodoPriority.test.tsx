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
  deadlineHour: null,
  category: null,
};

function renderTodoItem(todo: Todo) {
  const toggleTodo = vi.fn();
  const removeTodo = vi.fn();
  const saveTodo = vi.fn(() => true);
  render(
    <TodoItem
      todo={todo}
      toggleTodo={toggleTodo}
      removeTodo={removeTodo}
      saveTodo={saveTodo}
    />
  );
  return { toggleTodo, removeTodo, saveTodo };
}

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
    renderTodoItem({ ...baseTodo, priority: "low" });
    expect(screen.getByText("Baja", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
  });

  it("El indicador visual corresponde al nivel asignado (media)", () => {
    renderTodoItem({ ...baseTodo, priority: "medium" });
    expect(screen.getByText("Media", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
  });

  it("El indicador visual muestra 'Sin prioridad' cuando priority es null", () => {
    renderTodoItem(baseTodo);
    expect(screen.getByText("Sin prioridad", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
  });

  it("El indicador visual corresponde al nivel asignado (alta)", () => {
    renderTodoItem({ ...baseTodo, priority: "high" });
    expect(screen.getByText("Alta", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
  });

  it("Cambiar la prioridad de una tarea existente a null", () => {
    const { saveTodo } = renderTodoItem({ ...baseTodo, priority: "high" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const select = screen.getByLabelText("Prioridad de la tarea: Task 1");
    fireEvent.change(select, { target: { value: "" } });
    expect(saveTodo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(saveTodo).toHaveBeenCalledTimes(1);
    expect(saveTodo).toHaveBeenCalledWith("todo-1", expect.objectContaining({ priority: null }));
  });

  it("El control de la tarjeta permite modificar la prioridad", () => {
    const { saveTodo } = renderTodoItem(baseTodo);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const select = screen.getByLabelText("Prioridad de la tarea: Task 1");
    fireEvent.change(select, { target: { value: "high" } });
    expect(saveTodo).not.toHaveBeenCalled();
    expect((select as HTMLSelectElement).value).toBe("high");
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(saveTodo).toHaveBeenCalledWith("todo-1", expect.objectContaining({ priority: "high" }));
  });
});
