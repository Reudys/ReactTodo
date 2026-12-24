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
    render(
      <TodoItem
        todo={{ ...baseTodo, category: "trabajo" }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={vi.fn()}
      />
    );
    expect(screen.getByText("Trabajo", { selector: "span.task-category-indicator" })).toBeInTheDocument();
  });

  it("La tarjeta muestra «Sin categoría» cuando la categoría es null", () => {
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
    expect(screen.getByText("Sin categoría", { selector: "span.task-category-indicator" })).toBeInTheDocument();
  });

  it("El selector de la tarjeta permite cambiar la categoría", () => {
    const setCategory = vi.fn();
    render(
      <TodoItem
        todo={baseTodo}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={setCategory}
      />
    );
    const select = screen.getByLabelText("Categoría de la tarea: Task 1");
    fireEvent.change(select, { target: { value: "estudios" } });
    expect(setCategory).toHaveBeenCalledWith("todo-1", "estudios");
  });

  it("El selector de la tarjeta permite volver a null", () => {
    const setCategory = vi.fn();
    render(
      <TodoItem
        todo={{ ...baseTodo, category: "hogar" }}
        toggleTodo={vi.fn()}
        removeTodo={vi.fn()}
        updateTodo={vi.fn()}
        setTodoPriority={vi.fn()}
        setDeadline={vi.fn()}
        setCategory={setCategory}
      />
    );
    const select = screen.getByLabelText("Categoría de la tarea: Task 1");
    fireEvent.change(select, { target: { value: "" } });
    expect(setCategory).toHaveBeenCalledWith("todo-1", null);
  });
});
