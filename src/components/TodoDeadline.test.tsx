import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { TodoForm } from "./TodoForm";
import { TodoItem } from "./TodoItem";
import { formatDeadline } from "./TodoItem";
import { isTaskOverdue } from "../lib/deadline";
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
    renderTodoItem({ ...baseTodo, deadline: "2026-12-25" });
    expect(screen.getByText("Fecha límite: 25/12/2026")).toBeInTheDocument();
  });

  it("El input de fecha de la tarjeta solo modifica el borrador", () => {
    const { saveTodo } = renderTodoItem(baseTodo);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
    fireEvent.change(dateInput, { target: { value: "2026-12-25" } });
    expect(saveTodo).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Hora límite de la tarea: Task 1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(saveTodo).not.toHaveBeenCalled();
    expect(screen.queryByText("Fecha límite")).toBeNull();
  });

  it("El botón 'Quitar fecha' establece en el borrador deadline y deadlineHour en null", () => {
    const { saveTodo } = renderTodoItem({ ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Quitar fecha" }));
    const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
    expect((dateInput as HTMLInputElement).value).toBe("");
    expect(screen.queryByLabelText("Hora límite de la tarea: Task 1")).toBeNull();
    expect(saveTodo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
  });

  it("Vaciar el campo de fecha establece en el borrador deadline y deadlineHour en null", () => {
    const { saveTodo } = renderTodoItem({ ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
    fireEvent.change(dateInput, { target: { value: "" } });
    expect((dateInput as HTMLInputElement).value).toBe("");
    expect(screen.queryByLabelText("Hora límite de la tarea: Task 1")).toBeNull();
    expect(saveTodo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
  });

  it("Cambiar la fecha a un valor nuevo conserva la hora del borrador", () => {
    const { saveTodo } = renderTodoItem({ ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
    fireEvent.change(dateInput, { target: { value: "2026-12-26" } });
    const hourInput = screen.getByLabelText("Hora límite de la tarea: Task 1");
    expect((hourInput as HTMLInputElement).value).toBe("18:00");
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(saveTodo).toHaveBeenCalledWith("todo-1", expect.objectContaining({
      deadline: "2026-12-26",
      deadlineHour: "18:00",
    }));
  });

  it("Los inputs de fecha y hora no son visibles en modo lectura y muestran sus valores iniciales al pulsar «Editar»", () => {
    renderTodoItem({ ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" });
    expect(screen.queryByLabelText("Fecha límite de la tarea: Task 1")).toBeNull();
    expect(screen.queryByLabelText("Hora límite de la tarea: Task 1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const dateInput = screen.getByLabelText("Fecha límite de la tarea: Task 1");
    expect((dateInput as HTMLInputElement).value).toBe("2026-12-25");
    const hourInput = screen.getByLabelText("Hora límite de la tarea: Task 1");
    expect((hourInput as HTMLInputElement).value).toBe("18:00");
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
    renderTodoItem({ ...baseTodo, deadline: "2026-12-20" });
    expect(screen.getByText("Vencida")).toBeInTheDocument();
    expect(screen.getByText("Fecha límite: 20/12/2026")).toBeInTheDocument();
  });

  it("Una tarea completada con fecha pasada no muestra «Vencida»", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25"));
    renderTodoItem({ ...baseTodo, deadline: "2026-12-20", completed: true });
    expect(screen.queryByText("Vencida")).toBeNull();
  });

  it("Una tarea sin fecha no muestra «Fecha límite» ni el botón «Quitar fecha»", () => {
    renderTodoItem(baseTodo);
    expect(screen.queryByText("Fecha límite")).toBeNull();
    expect(screen.queryByRole("button", { name: "Quitar fecha" })).toBeNull();
  });

  it("El formulario muestra el input de hora cuando se selecciona una fecha", () => {
    render(<TodoForm addTodo={vi.fn()} />);
    expect(screen.queryByLabelText("Hora límite")).toBeNull();
    const dateInput = screen.getByLabelText("Fecha límite");
    fireEvent.change(dateInput, { target: { value: "2026-12-25" } });
    expect(screen.getByLabelText("Hora límite")).toBeInTheDocument();
  });

  it("Se crea una tarea con la fecha y la hora límite seleccionadas", () => {
    const addTodo = vi.fn();
    render(<TodoForm addTodo={addTodo} />);
    const input = screen.getByLabelText("Nueva tarea");
    fireEvent.change(input, { target: { value: "Comprar leche" } });
    const dateInput = screen.getByLabelText("Fecha límite");
    fireEvent.change(dateInput, { target: { value: "2026-12-25" } });
    const hourInput = screen.getByLabelText("Hora límite");
    fireEvent.change(hourInput, { target: { value: "18:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    expect(addTodo).toHaveBeenCalledTimes(1);
    expect(addTodo).toHaveBeenCalledWith("Comprar leche", null, "2026-12-25", "18:00", null);
  });

  it("La tarjeta muestra la fecha y la hora límite", () => {
    renderTodoItem({ ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" });
    expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
  });

  it("El input de hora de la tarjeta permite modificar la hora", () => {
    const { saveTodo } = renderTodoItem({ ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const hourInput = screen.getByLabelText("Hora límite de la tarea: Task 1");
    fireEvent.change(hourInput, { target: { value: "19:00" } });
    expect(saveTodo).not.toHaveBeenCalled();
    expect((hourInput as HTMLInputElement).value).toBe("19:00");
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("Fecha límite: 25/12/2026, 18:00")).toBeInTheDocument();
  });

  it("isTaskOverdue: tarea pendiente con fecha hoy a las 18:00 y ahora 19:00 es vencida", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25T19:00:00"));
    const todo: Todo = { ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" };
    expect(isTaskOverdue(todo, "2026-12-25")).toBe(true);
  });

  it("isTaskOverdue: tarea pendiente con fecha hoy a las 20:00 y ahora 19:00 no está vencida", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25T19:00:00"));
    const todo: Todo = { ...baseTodo, deadline: "2026-12-25", deadlineHour: "20:00" };
    expect(isTaskOverdue(todo, "2026-12-25")).toBe(false);
  });

  it("isTaskOverdue: tarea pendiente con fecha hoy a las 18:00 y ahora 18:00 no está vencida", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25T18:00:00"));
    const todo: Todo = { ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00" };
    expect(isTaskOverdue(todo, "2026-12-25")).toBe(false);
  });

  it("isTaskOverdue: tarea completada con fecha hoy a las 18:00 y ahora 19:00 no está vencida", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25T19:00:00"));
    const todo: Todo = { ...baseTodo, deadline: "2026-12-25", deadlineHour: "18:00", completed: true };
    expect(isTaskOverdue(todo, "2026-12-25")).toBe(false);
  });

  it("formatDeadline incluye la hora cuando se proporciona", () => {
    expect(formatDeadline("2026-12-25", "18:00")).toBe("25/12/2026, 18:00");
  });
});
