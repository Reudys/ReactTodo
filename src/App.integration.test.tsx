import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import App from "./App";
import type { Todo } from "./types/todo";

afterEach(cleanup);

const seedTodos: Todo[] = [
  { id: "t1", text: "Árbol", completed: false, createdAt: 1, priority: null, deadline: null, category: null },
  { id: "t2", text: "Comida", completed: false, createdAt: 2, priority: null, deadline: null, category: "trabajo" },
  { id: "t3", text: "Cena", completed: true, createdAt: 3, priority: null, deadline: null, category: null },
  { id: "t4", text: "Gato", completed: true, createdAt: 4, priority: null, deadline: null, category: "trabajo" },
  { id: "t5", text: "Lata", completed: false, createdAt: 5, priority: null, deadline: null, category: "trabajo" },
  { id: "t6", text: "Pata", completed: true, createdAt: 6, priority: null, deadline: null, category: "trabajo" },
];

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(
    "todos-v1",
    JSON.stringify({ version: 1, todos: seedTodos })
  );
});

const getTaskItem = (text: string): HTMLElement => {
  const el = screen.getByText(text);
  const item = el.closest("li");
  if (!item) throw new Error(`No se encontró el ítem de lista para ${text}`);
  return item as HTMLElement;
};

const expectStatValue = (label: string, value: string) => {
  const labelEl = screen.getByText(label);
  const card = labelEl.closest('[role="listitem"]');
  if (!card) throw new Error(`No se encontró la tarjeta de estadística para ${label}`);
  expect(card).toHaveTextContent(value);
};

const goToStats = () => {
  fireEvent.click(screen.getByRole("button", { name: "Estadísticas" }));
};

describe("Integración de búsqueda, filtros, ordenamiento y acciones con el hook real", () => {
  it("muestra todas las tareas por defecto", () => {
    render(<App />);
    ["Árbol", "Comida", "Cena", "Gato", "Lata", "Pata"].forEach((text) => {
      expect(screen.getByText(text)).toBeInTheDocument();
    });
  });

  it("la búsqueda por texto filtra la lista", () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Buscar tareas"), { target: { value: "Comida" } });
    expect(screen.getByText("Comida")).toBeInTheDocument();
    expect(screen.queryByText("Árbol")).not.toBeInTheDocument();
    expect(screen.queryByText("Cena")).not.toBeInTheDocument();
    expect(screen.queryByText("Gato")).not.toBeInTheDocument();
    expect(screen.queryByText("Lata")).not.toBeInTheDocument();
    expect(screen.queryByText("Pata")).not.toBeInTheDocument();
  });

  it("el filtro de estado Pendientes muestra solo las pendientes", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Ver tareas pendientes" }));
    ["Árbol", "Comida", "Lata"].forEach((text) => {
      expect(screen.getByText(text)).toBeInTheDocument();
    });
    ["Cena", "Gato", "Pata"].forEach((text) => {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    });
  });

  it("el filtro de estado Completadas muestra solo las completadas", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Ver tareas completadas" }));
    ["Cena", "Gato", "Pata"].forEach((text) => {
      expect(screen.getByText(text)).toBeInTheDocument();
    });
    ["Árbol", "Comida", "Lata"].forEach((text) => {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    });
  });

  it("el filtro por categoría Trabajo muestra solo las de esa categoría", () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Filtrar por categoría"), { target: { value: "trabajo" } });
    ["Comida", "Gato", "Lata", "Pata"].forEach((text) => {
      expect(screen.getByText(text)).toBeInTheDocument();
    });
    ["Árbol", "Cena"].forEach((text) => {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    });
  });

  it("el ordenamiento reciente ordena de más reciente a más antigua", () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Ordenar tareas"), { target: { value: "recent" } });
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(6);
    const expectedOrder = ["Pata", "Lata", "Gato", "Cena", "Comida", "Árbol"];
    expectedOrder.forEach((text, index) => {
      expect(within(items[index]).getByText(text)).toBeInTheDocument();
    });
  });

  it("la combinación de búsqueda, filtro de estado, categoría y ordenamiento muestra exactamente las tareas esperadas", () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Buscar tareas"), { target: { value: "a" } });
    fireEvent.click(screen.getByRole("button", { name: "Ver tareas completadas" }));
    fireEvent.change(screen.getByLabelText("Filtrar por categoría"), { target: { value: "trabajo" } });
    fireEvent.change(screen.getByLabelText("Ordenar tareas"), { target: { value: "recent" } });
    expect(screen.getByText("Pata")).toBeInTheDocument();
    expect(screen.getByText("Gato")).toBeInTheDocument();
    expect(screen.queryByText("Árbol")).not.toBeInTheDocument();
    expect(screen.queryByText("Comida")).not.toBeInTheDocument();
    expect(screen.queryByText("Cena")).not.toBeInTheDocument();
    expect(screen.queryByText("Lata")).not.toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText("Pata")).toBeInTheDocument();
    expect(within(items[1]).getByText("Gato")).toBeInTheDocument();
  });

  it("completar una tarea cambia su estado visual y actualiza los contadores", () => {
    render(<App />);
    const item = getTaskItem("Árbol");
    expect(within(item).getByRole("button", { name: "Completar" })).toBeInTheDocument();
    fireEvent.click(within(item).getByRole("button", { name: "Completar" }));
    expect(within(item).queryByRole("button", { name: "Completar" })).not.toBeInTheDocument();
    expect(within(item).getByRole("button", { name: "Deshacer" })).toBeInTheDocument();
    goToStats();
    expectStatValue("Total de tareas", "6");
    expectStatValue("Completadas", "4");
    expectStatValue("Pendientes", "2");
  });

  it("deshacer una tarea completada la devuelve a pendiente y actualiza los contadores", () => {
    render(<App />);
    const item = getTaskItem("Gato");
    expect(within(item).getByRole("button", { name: "Deshacer" })).toBeInTheDocument();
    fireEvent.click(within(item).getByRole("button", { name: "Deshacer" }));
    expect(within(item).getByRole("button", { name: "Completar" })).toBeInTheDocument();
    expect(within(item).queryByRole("button", { name: "Deshacer" })).not.toBeInTheDocument();
    goToStats();
    expectStatValue("Total de tareas", "6");
    expectStatValue("Completadas", "2");
    expectStatValue("Pendientes", "4");
  });

  it("eliminar una tarea hace desaparecer la tarea de la lista y actualiza los contadores", () => {
    render(<App />);
    const item = getTaskItem("Árbol");
    fireEvent.click(within(item).getByRole("button", { name: "Eliminar" }));
    expect(screen.queryByText("Árbol")).not.toBeInTheDocument();
    goToStats();
    expectStatValue("Total de tareas", "5");
    expectStatValue("Completadas", "3");
    expectStatValue("Pendientes", "2");
  });

  it("los criterios seleccionados se conservan al cambiar de sección y regresar a Tareas", () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Buscar tareas"), { target: { value: "Comida" } });
    fireEvent.click(screen.getByRole("button", { name: "Ver tareas pendientes" }));
    fireEvent.change(screen.getByLabelText("Filtrar por categoría"), { target: { value: "trabajo" } });
    fireEvent.change(screen.getByLabelText("Ordenar tareas"), { target: { value: "recent" } });
    expect(screen.getByText("Comida")).toBeInTheDocument();
    expect(screen.queryByText("Árbol")).not.toBeInTheDocument();
    expect(screen.queryByText("Cena")).not.toBeInTheDocument();
    expect(screen.queryByText("Gato")).not.toBeInTheDocument();
    expect(screen.queryByText("Lata")).not.toBeInTheDocument();
    expect(screen.queryByText("Pata")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));
    fireEvent.click(screen.getByRole("button", { name: "Tareas" }));
    expect(screen.getByText("Comida")).toBeInTheDocument();
    expect(screen.queryByText("Árbol")).not.toBeInTheDocument();
    expect(screen.queryByText("Cena")).not.toBeInTheDocument();
    expect(screen.queryByText("Gato")).not.toBeInTheDocument();
    expect(screen.queryByText("Lata")).not.toBeInTheDocument();
    expect(screen.queryByText("Pata")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Buscar tareas")).toHaveValue("Comida");
    expect(screen.getByLabelText("Filtrar por categoría")).toHaveValue("trabajo");
    expect(screen.getByLabelText("Ordenar tareas")).toHaveValue("recent");
  });
});
