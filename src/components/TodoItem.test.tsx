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

describe("TodoItem", () => {
  describe("modo de lectura", () => {
    it("Muestra los campos como texto o indicadores, sin controles de edición", () => {
      renderTodoItem({
        ...baseTodo,
        priority: "high",
        category: "trabajo",
        deadline: "2026-12-25",
        deadlineHour: "18:00",
      });
      expect(screen.getByText("Task 1")).toBeInTheDocument();
      expect(screen.getByText("Alta", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
      expect(screen.getByText("Trabajo", { selector: "span.task-category-indicator" })).toBeInTheDocument();
      expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
      expect(screen.queryByLabelText("Editar texto de la tarea")).toBeNull();
      expect(screen.queryByLabelText("Prioridad de la tarea: Task 1")).toBeNull();
      expect(screen.queryByLabelText("Categoría de la tarea: Task 1")).toBeNull();
      expect(screen.queryByLabelText("Fecha límite de la tarea: Task 1")).toBeNull();
      expect(screen.queryByLabelText("Hora límite de la tarea: Task 1")).toBeNull();
      expect(screen.queryByRole("button", { name: "Quitar fecha" })).toBeNull();
    });
  });

  describe("edición inline", () => {
    it("Al pulsar Editar se inicializa el borrador con el contenido original", () => {
      renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      expect(input).toHaveValue("Task 1");
    });

    it("Al cambiar el texto y pulsar Guardar, saveTodo se llama con el borrador actualizado", () => {
      const { saveTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(input, { target: { value: "  Tarea editada  " } });
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
      expect(saveTodo).toHaveBeenCalledTimes(1);
      expect(saveTodo).toHaveBeenCalledWith("todo-1", expect.objectContaining({
        id: "todo-1",
        text: "  Tarea editada  ",
        completed: false,
        createdAt: 1000,
        priority: null,
        deadline: null,
        category: null,
      }));
    });

    it("Después de guardar correctamente, se sale del modo edición", () => {
      const { saveTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const editInput = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(editInput, { target: { value: "Nueva" } });
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
      expect(saveTodo).toHaveBeenCalledWith("todo-1", expect.objectContaining({ text: "Nueva" }));
      expect(screen.queryByLabelText("Editar texto de la tarea")).toBeNull();
      expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
      expect(screen.getByText("Task 1")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    });

    it("Al pulsar Cancelar, se descartan los cambios y no se llama a saveTodo", () => {
      const { saveTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(input, { target: { value: "Descartado" } });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(saveTodo).not.toHaveBeenCalled();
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

  describe("Modo de edición exclusivo", () => {
    it("Los campos no son editables en el modo normal", () => {
      render(
        <TodoItem
          todo={{ ...baseTodo, priority: "high", category: "trabajo", deadline: "2026-12-25", deadlineHour: "18:00" }}
          toggleTodo={vi.fn()}
          removeTodo={vi.fn()}
          saveTodo={vi.fn()}
        />
      );
      expect(screen.queryByLabelText("Prioridad de la tarea: Task 1")).toBeNull();
      expect(screen.queryByLabelText("Categoría de la tarea: Task 1")).toBeNull();
      expect(screen.queryByLabelText("Fecha límite de la tarea: Task 1")).toBeNull();
      expect(screen.queryByLabelText("Hora límite de la tarea: Task 1")).toBeNull();
      expect(screen.queryByRole("button", { name: "Quitar fecha" })).toBeNull();
      expect(screen.getByText("Task 1")).toBeInTheDocument();
      expect(screen.getByText("Alta", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
      expect(screen.getByText("Trabajo", { selector: "span.task-category-indicator" })).toBeInTheDocument();
      expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
    });

    it("Pulsar «Editar» habilita los controles de prioridad, categoría, fecha y hora", () => {
      render(
        <TodoItem
          todo={{ ...baseTodo, priority: "high", category: "trabajo", deadline: "2026-12-25", deadlineHour: "18:00" }}
          toggleTodo={vi.fn()}
          removeTodo={vi.fn()}
          saveTodo={vi.fn()}
        />
      );
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      expect(screen.getByLabelText("Prioridad de la tarea: Task 1")).toBeInTheDocument();
      expect(screen.getByLabelText("Categoría de la tarea: Task 1")).toBeInTheDocument();
      expect(screen.getByLabelText("Fecha límite de la tarea: Task 1")).toBeInTheDocument();
      expect(screen.getByLabelText("Hora límite de la tarea: Task 1")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Quitar fecha" })).toBeInTheDocument();
    });

    it("Editar una tarea no habilita los controles de las demás", () => {
      render(
        <>
          <TodoItem
            todo={baseTodo}
            toggleTodo={vi.fn()}
            removeTodo={vi.fn()}
            saveTodo={vi.fn()}
          />
          <TodoItem
            todo={{ ...baseTodo, text: "Task 2", priority: "low", category: "personal" }}
            toggleTodo={vi.fn()}
            removeTodo={vi.fn()}
            saveTodo={vi.fn()}
          />
        </>
      );
      const editButtons = screen.getAllByRole("button", { name: "Editar" });
      fireEvent.click(editButtons[0]);
      expect(screen.getByLabelText("Prioridad de la tarea: Task 1")).toBeInTheDocument();
      expect(screen.queryByLabelText("Prioridad de la tarea: Task 2")).toBeNull();
    });

    it("La fecha y hora límite se editan solo en el borrador", () => {
      const { saveTodo } = renderTodoItem({
        ...baseTodo,
        deadline: "2026-12-25",
        deadlineHour: "18:00",
      });
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
      expect((dateInput as HTMLInputElement).value).toBe("2026-12-25");
      const hourInput = screen.getByLabelText("Hora límite de la tarea: Task 1");
      expect((hourInput as HTMLInputElement).value).toBe("18:00");
      fireEvent.change(hourInput, { target: { value: "19:00" } });
      fireEvent.change(dateInput, { target: { value: "2026-12-26" } });
      expect((hourInput as HTMLInputElement).value).toBe("19:00");
      expect(saveTodo).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(saveTodo).not.toHaveBeenCalled();
      expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
    });
  });

  describe("Escenarios del borrador", () => {
    it("Ningún cambio se persiste al modificar los controles", () => {
      const { saveTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      fireEvent.change(screen.getByLabelText("Editar texto de la tarea"), { target: { value: "Texto modificado" } });
      fireEvent.change(screen.getByLabelText("Prioridad de la tarea: Task 1"), { target: { value: "high" } });
      fireEvent.change(screen.getByLabelText("Categoría de la tarea: Task 1"), { target: { value: "personal" } });
      const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
      fireEvent.change(dateInput, { target: { value: "2026-12-25" } });
      const hourInput = screen.getByLabelText("Hora límite de la tarea: Task 1");
      fireEvent.change(hourInput, { target: { value: "18:00" } });
      fireEvent.click(screen.getByRole("button", { name: "Quitar fecha" }));
      expect(saveTodo).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(saveTodo).not.toHaveBeenCalled();
      expect(screen.getByText("Task 1")).toBeInTheDocument();
      expect(screen.getByText("Sin prioridad", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
      expect(screen.getByText("Sin categoría", { selector: "span.task-category-indicator" })).toBeInTheDocument();
      expect(screen.queryByText("Fecha límite")).toBeNull();
      expect(screen.queryByLabelText("Fecha límite de la tarea: Task 1")).toBeNull();
    });

    it("Cambiar texto y cancelar conserva el texto original", () => {
      const { saveTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const input = screen.getByLabelText("Editar texto de la tarea");
      fireEvent.change(input, { target: { value: "Texto descartado" } });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(saveTodo).not.toHaveBeenCalled();
      expect(screen.queryByLabelText("Editar texto de la tarea")).toBeNull();
      expect(screen.getByText("Task 1")).toBeInTheDocument();
    });

    it("Cambiar prioridad y cancelar conserva la prioridad original", () => {
      const { saveTodo } = renderTodoItem({ ...baseTodo, priority: "low" });
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const select = screen.getByLabelText("Prioridad de la tarea: Task 1");
      fireEvent.change(select, { target: { value: "high" } });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(saveTodo).not.toHaveBeenCalled();
      expect(screen.queryByLabelText("Prioridad de la tarea: Task 1")).toBeNull();
      expect(screen.getByText("Baja", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
    });

    it("Cambiar categoría y cancelar conserva la categoría original", () => {
      const { saveTodo } = renderTodoItem({ ...baseTodo, category: "trabajo" });
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const select = screen.getByLabelText("Categoría de la tarea: Task 1");
      fireEvent.change(select, { target: { value: "personal" } });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(saveTodo).not.toHaveBeenCalled();
      expect(screen.queryByLabelText("Categoría de la tarea: Task 1")).toBeNull();
      expect(screen.getByText("Trabajo", { selector: "span.task-category-indicator" })).toBeInTheDocument();
    });

    it("Cambiar fecha y cancelar conserva la fecha original", () => {
      const { saveTodo } = renderTodoItem({ ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" });
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
      fireEvent.change(dateInput, { target: { value: "2026-12-26" } });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(saveTodo).not.toHaveBeenCalled();
      expect(screen.queryByLabelText("Fecha límite de la tarea: Task 1")).toBeNull();
      expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
    });

    it("Cambiar hora y cancelar conserva la hora original", () => {
      const { saveTodo } = renderTodoItem({ ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" });
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const hourInput = screen.getByLabelText("Hora límite de la tarea: Task 1");
      fireEvent.change(hourInput, { target: { value: "19:00" } });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(saveTodo).not.toHaveBeenCalled();
      expect(screen.queryByLabelText("Hora límite de la tarea: Task 1")).toBeNull();
      expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
    });

    it("Quitar fecha y cancelar restaura fecha y hora", () => {
      const { saveTodo } = renderTodoItem({ ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" });
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      fireEvent.click(screen.getByRole("button", { name: "Quitar fecha" }));
      expect(screen.queryByLabelText("Hora límite de la tarea: Task 1")).toBeNull();
      const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
      expect((dateInput as HTMLInputElement).value).toBe("");
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(saveTodo).not.toHaveBeenCalled();
      expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
      expect(screen.queryByLabelText("Fecha límite de la tarea: Task 1")).toBeNull();
    });

    it("Guardar aplica correctamente todos los campos modificados", () => {
      const { saveTodo } = renderTodoItem(baseTodo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      fireEvent.change(screen.getByLabelText("Editar texto de la tarea"), { target: { value: "Nueva tarea" } });
      fireEvent.change(screen.getByLabelText("Prioridad de la tarea: Task 1"), { target: { value: "high" } });
      fireEvent.change(screen.getByLabelText("Categoría de la tarea: Task 1"), { target: { value: "personal" } });
      const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
      fireEvent.change(dateInput, { target: { value: "2026-12-25" } });
      const hourInput = screen.getByLabelText("Hora límite de la tarea: Task 1");
      fireEvent.change(hourInput, { target: { value: "18:00" } });
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
      expect(saveTodo).toHaveBeenCalledTimes(1);
      expect(saveTodo).toHaveBeenCalledWith("todo-1", {
        id: "todo-1",
        text: "Nueva tarea",
        completed: false,
        createdAt: 1000,
        priority: "high",
        deadline: "2026-12-25",
        deadlineHour: "18:00",
        category: "personal",
      });
      expect(screen.queryByLabelText("Editar texto de la tarea")).toBeNull();
    });

    it("Guardar sin modificar campos conserva sus valores", () => {
      const todo: Todo = {
        ...baseTodo,
        priority: "low",
        category: "hogar",
        deadline: "2026-12-25",
        deadlineHour: "18:00",
      };
      const { saveTodo } = renderTodoItem(todo);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
      expect(saveTodo).toHaveBeenCalledTimes(1);
      expect(saveTodo).toHaveBeenCalledWith("todo-1", todo);
    });

    it("Una tarea no afecta el borrador de otra tarea", () => {
      const todo1: Todo = { ...baseTodo, text: "Task 1", priority: null };
      const todo2: Todo = { ...baseTodo, id: "todo-2", text: "Task 2", priority: "low" };
      const saveTodo = vi.fn(() => true);
      render(
        <>
          <TodoItem todo={todo1} toggleTodo={vi.fn()} removeTodo={vi.fn()} saveTodo={saveTodo} />
          <TodoItem todo={todo2} toggleTodo={vi.fn()} removeTodo={vi.fn()} saveTodo={saveTodo} />
        </>
      );
      const editButtons = screen.getAllByRole("button", { name: "Editar" });
      fireEvent.click(editButtons[0]);
      const select1 = screen.getByLabelText("Prioridad de la tarea: Task 1");
      fireEvent.change(select1, { target: { value: "high" } });
      fireEvent.click(editButtons[1]);
      const select2 = screen.getByLabelText("Prioridad de la tarea: Task 2");
      fireEvent.change(select2, { target: { value: "medium" } });
      expect(saveTodo).not.toHaveBeenCalled();
      expect((select1 as HTMLSelectElement).value).toBe("high");
      expect((select2 as HTMLSelectElement).value).toBe("medium");
      fireEvent.click(screen.getAllByRole("button", { name: "Cancelar" })[0]);
      expect(screen.getByText("Sin prioridad", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
      fireEvent.click(screen.getAllByRole("button", { name: "Cancelar" })[0]);
      expect(screen.getByText("Baja", { selector: "span.task-priority-indicator" })).toBeInTheDocument();
      expect(saveTodo).not.toHaveBeenCalled();
    });

    it("Eliminar y completar siguen funcionando fuera del modo edición", () => {
      const { toggleTodo, removeTodo } = renderTodoItem(baseTodo);
      expect(screen.getByRole("button", { name: "Completar" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Completar" }));
      expect(toggleTodo).toHaveBeenCalledWith("todo-1");
      fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
      expect(removeTodo).toHaveBeenCalledWith("todo-1");
    });
  });
});
