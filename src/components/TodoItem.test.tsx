import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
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

function renderTodoItem(todo: Todo) {
  const updateTodo = vi.fn();
  const toggleTodo = vi.fn();
  const removeTodo = vi.fn();
  const setTodoPriority = vi.fn();
  const setDeadline = vi.fn();
  const setCategory = vi.fn();
  render(
    <TodoItem
      todo={todo}
      toggleTodo={toggleTodo}
      removeTodo={removeTodo}
      updateTodo={updateTodo}
      setTodoPriority={setTodoPriority}
      setDeadline={setDeadline}
      setCategory={setCategory}
    />
  );
  return { updateTodo, toggleTodo, removeTodo, setTodoPriority, setDeadline };
}

describe("TodoItem", () => {
  describe("edición inline", () => {
    it("Muestra el campo de texto con el contenido original al pulsar Editar", () => {
      renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      expect(input).toHaveValue("Task 1");
    });

    it("Al guardar un texto válido, llama a updateTodo con el ID y el texto sin espacios sobrantes", () => {
      const { updateTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(input, { target: { value: "  Tarea editada  " } });
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
      expect(updateTodo).toHaveBeenCalledTimes(1);
      expect(updateTodo).toHaveBeenCalledWith("todo-1", "Tarea editada");
    });

    it("Después de guardar correctamente, se sale del modo edición", () => {
      renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(input, { target: { value: "Nueva" } });
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
      expect(screen.queryByLabelText("Editar texto de la tarea")).toBeNull();
      expect(screen.getByText("Task 1")).toBeInTheDocument();
    });

    it("Al pulsar Cancelar, se descartan los cambios y no se llama a updateTodo", () => {
      const { updateTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(input, { target: { value: "Descartado" } });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(updateTodo).not.toHaveBeenCalled();
      expect(screen.queryByLabelText("Editar texto de la tarea")).toBeNull();
      expect(screen.getByText("Task 1")).toBeInTheDocument();
    });

    it("Al guardar un texto vacío, se mantiene el modo edición y aparece el mensaje de validación", () => {
      renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(input, { target: { value: "" } });
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
      expect(screen.getByText("El texto de la tarea no puede estar vacío.")).toBeInTheDocument();
      expect(screen.getByLabelText("Editar texto de la tarea")).toBeInTheDocument();
      expect(screen.queryByText("Task 1")).toBeNull();
    });

    it("Al guardar un texto compuesto únicamente por espacios, se mantiene el modo edición y aparece el mensaje de validación", () => {
      renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(input, { target: { value: "   " } });
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
      expect(screen.getByText("El texto de la tarea no puede estar vacío.")).toBeInTheDocument();
      expect(screen.getByLabelText("Editar texto de la tarea")).toBeInTheDocument();
      expect(screen.queryByText("Task 1")).toBeNull();
    });

    it("Una tarea completada también permite entrar en modo edición", () => {
      const completedTodo: Todo = { ...baseTodo, completed: true };
      renderTodoItem(completedTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      expect(input).toHaveValue("Task 1");
    });
  });

  describe("acciones de la tarea", () => {
    it("Completar una tarea mediante su botón invoca toggleTodo con el id", () => {
      const { toggleTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Completar" }));
      expect(toggleTodo).toHaveBeenCalledWith("todo-1");
    });

    it("Una tarea pendiente muestra el botón Completar y no Deshacer", () => {
      renderTodoItem(baseTodo);
      expect(screen.getByRole("button", { name: "Completar" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Deshacer" })).not.toBeInTheDocument();
    });

    it("Deshacer una tarea completada invoca toggleTodo con el id", () => {
      const completedTodo: Todo = { ...baseTodo, completed: true };
      const { toggleTodo } = renderTodoItem(completedTodo);
      expect(screen.getByRole("button", { name: "Deshacer" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Completar" })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
      expect(toggleTodo).toHaveBeenCalledWith("todo-1");
    });

    it("Eliminar una tarea invoca removeTodo con el id", () => {
      const { removeTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
      expect(removeTodo).toHaveBeenCalledWith("todo-1");
    });

    it("Una tarea pendiente muestra el texto sin la clase completed y el botón Completar", () => {
      renderTodoItem(baseTodo);
      expect(screen.getByText("Task 1").closest("span.task-text")).not.toHaveClass("completed");
      expect(screen.getByRole("button", { name: "Completar" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Deshacer" })).not.toBeInTheDocument();
    });

    it("Una tarea completada muestra el texto con la clase completed y el botón Deshacer", () => {
      const completedTodo: Todo = { ...baseTodo, completed: true };
      renderTodoItem(completedTodo);
      expect(screen.getByText("Task 1").closest("span.task-text")).toHaveClass("completed");
      expect(screen.getByRole("button", { name: "Deshacer" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Completar" })).not.toBeInTheDocument();
    });
  });
});
