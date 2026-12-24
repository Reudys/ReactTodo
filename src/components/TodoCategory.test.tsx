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

describe("Categorías en formulario y tarjetas", () => {
  it("El selector del formulario incluye las categorías y «Sin categoría»", () => {
    render(<TodoForm addTodo={vi.fn()} />);
    expect(screen.getByRole("option", { name: "Sin categoría" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Trabajo" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Personal" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Estudios" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Hogar" })).toBeInTheDocument();
  });

  it("Se crea una tarea con la categoría seleccionada", () => {
    const addTodo = vi.fn();
    render(<TodoForm addTodo={addTodo} />);
    const input = screen.getByLabelText("Nueva tarea");
    fireEvent.change(input, { target: { value: "Comprar leche" } });
    const categorySelect = screen.getByLabelText("Categoría");
    fireEvent.change(categorySelect, { target: { value: "personal" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    expect(addTodo).toHaveBeenCalledTimes(1);
    expect(addTodo).toHaveBeenCalledWith("Comprar leche", null, null, null, "personal");
  });

  it("La tarjeta muestra la etiqueta de la categoría", () => {
    renderTodoItem({ ...baseTodo, category: "trabajo" });
    expect(screen.getByText("Trabajo", { selector: "span.task-category-indicator" })).toBeInTheDocument();
  });

  it("La tarjeta muestra «Sin categoría» cuando la categoría es null", () => {
    renderTodoItem(baseTodo);
    expect(screen.getByText("Sin categoría", { selector: "span.task-category-indicator" })).toBeInTheDocument();
  });

  it("El selector de la tarjeta permite cambiar la categoría", () => {
    const { saveTodo } = renderTodoItem(baseTodo);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const select = screen.getByLabelText("Categoría de la tarea: Task 1");
    fireEvent.change(select, { target: { value: "estudios" } });
    expect(saveTodo).not.toHaveBeenCalled();
    expect((select as HTMLSelectElement).value).toBe("estudios");
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(saveTodo).toHaveBeenCalledWith("todo-1", expect.objectContaining({ category: "estudios" }));
  });

  it("El selector de la tarjeta permite volver a null", () => {
    const { saveTodo } = renderTodoItem({ ...baseTodo, category: "hogar" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const select = screen.getByLabelText("Categoría de la tarea: Task 1");
    fireEvent.change(select, { target: { value: "" } });
    expect(saveTodo).not.toHaveBeenCalled();
    expect((select as HTMLSelectElement).value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(saveTodo).toHaveBeenCalledWith("todo-1", expect.objectContaining({ category: null }));
  });
});
