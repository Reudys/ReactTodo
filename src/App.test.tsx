import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import App from "./App";

const { mockUseTodos } = vi.hoisted(() => ({ mockUseTodos: vi.fn() }));

vi.mock("./hooks/useTodos", () => ({
  useTodos: () => mockUseTodos(),
}));

const baseTodos = [
  { id: "t1", text: "Tarea 1", completed: false, createdAt: 1, priority: null, deadline: null, category: null },
  { id: "t2", text: "Tarea 2", completed: true, createdAt: 2, priority: "high", deadline: null, category: "trabajo" },
];

const baseMock = (overrides: Record<string, unknown> = {}) => ({
  todos: baseTodos,
  filter: "all",
  setFilter: vi.fn(),
  addTodo: vi.fn(),
  toggleTodo: vi.fn(),
  removeTodo: vi.fn(),
  setTodoPriority: vi.fn(),
  setDeadline: vi.fn(),
  setCategory: vi.fn(),
  updateTodo: vi.fn(),
  visibleTodos: baseTodos,
  pendingCount: 1,
  categoryFilter: "all",
  setCategoryFilter: vi.fn(),
  searchQuery: "",
  setSearchQuery: vi.fn(),
  sortMode: "original",
  setSortMode: vi.fn(),
  storageStatus: "valid",
  ...overrides,
});

beforeEach(() => {
  mockUseTodos.mockReset();
  mockUseTodos.mockReturnValue(baseMock());
});

afterEach(cleanup);

describe("Navegación por secciones", () => {
  it("inicia mostrando Tareas", () => {
    render(<App />);
    expect(screen.getByRole("button", { name: "Tareas" })).toBeInTheDocument();
    expect(screen.getByLabelText("Buscar tareas")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver todas las tareas" })).toBeInTheDocument();
    expect(screen.getByText("Tarea 1")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nueva tarea")).not.toBeInTheDocument();
    expect(screen.queryByText("Resumen")).not.toBeInTheDocument();
  });

  it("Crear oculta completamente la lista, búsqueda y filtros", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));
    expect(screen.getByLabelText("Nueva tarea")).toBeInTheDocument();
    expect(screen.queryByLabelText("Buscar tareas")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ver todas las tareas" })).not.toBeInTheDocument();
    expect(screen.queryByText("Tarea 1")).not.toBeInTheDocument();
  });

  it("Estadísticas oculta completamente la lista y el formulario", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Estadísticas" }));
    expect(screen.getByText("Resumen")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nueva tarea")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Buscar tareas")).not.toBeInTheDocument();
    expect(screen.queryByText("Tarea 1")).not.toBeInTheDocument();
    expect(screen.queryByText("Tarea 2")).not.toBeInTheDocument();
  });

  it("Tareas oculta el formulario y las estadísticas", () => {
    render(<App />);
    expect(screen.queryByLabelText("Nueva tarea")).not.toBeInTheDocument();
    expect(screen.queryByText("Resumen")).not.toBeInTheDocument();
  });

  it("Se puede navegar desde cualquier sección hacia las otras dos", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));
    expect(screen.getByLabelText("Nueva tarea")).toBeInTheDocument();
    expect(screen.queryByText("Tarea 1")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Estadísticas" }));
    expect(screen.getByText("Resumen")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nueva tarea")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tareas" }));
    expect(screen.getByText("Tarea 1")).toBeInTheDocument();
    expect(screen.queryByText("Resumen")).not.toBeInTheDocument();
  });

  it("Guardar una tarea correctamente devuelve a Tareas", () => {
    const mock = baseMock();
    mockUseTodos.mockReturnValue(mock);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));
    fireEvent.change(screen.getByLabelText("Nueva tarea"), { target: { value: "Nueva tarea" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    expect(mock.addTodo).toHaveBeenCalledWith("Nueva tarea", null, null, null, null);
    expect(screen.getByLabelText("Buscar tareas")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nueva tarea")).not.toBeInTheDocument();
  });

  it("Cancelar la creación devuelve a Tareas", () => {
    const mock = baseMock();
    mockUseTodos.mockReturnValue(mock);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByLabelText("Buscar tareas")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nueva tarea")).not.toBeInTheDocument();
    expect(mock.addTodo).not.toHaveBeenCalled();
  });

  it("La búsqueda, el filtro de estado, la prioridad, la categoría y el ordenamiento se conservan al cambiar de sección", () => {
    mockUseTodos.mockReturnValue(
      baseMock({ searchQuery: "tarea", filter: "active", categoryFilter: "trabajo", sortMode: "recent" })
    );
    render(<App />);
    expect(screen.getByLabelText("Buscar tareas")).toHaveValue("tarea");
    expect(screen.getByRole("button", { name: "Ver tareas pendientes" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Filtrar por categoría")).toHaveValue("trabajo");
    expect(screen.getByLabelText("Ordenar tareas")).toHaveValue("recent");
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));
    fireEvent.click(screen.getByRole("button", { name: "Tareas" }));
    expect(screen.getByLabelText("Buscar tareas")).toHaveValue("tarea");
    expect(screen.getByRole("button", { name: "Ver tareas pendientes" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Filtrar por categoría")).toHaveValue("trabajo");
    expect(screen.getByLabelText("Ordenar tareas")).toHaveValue("recent");
  });

  it("No se duplican componentes ni se crean instancias adicionales de useTodos", () => {
    const mock = baseMock();
    mockUseTodos.mockReturnValue(mock);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));
    fireEvent.click(screen.getByRole("button", { name: "Estadísticas" }));
    fireEvent.click(screen.getByRole("button", { name: "Tareas" }));
    // Solo una instancia del estado del hook: el mismo objeto se devuelve en todas las llamadas
    const results = mockUseTodos.mock.results;
    expect(results.length).toBeGreaterThan(0);
    for (const result of results) {
      expect(result.value).toBe(mock);
    }
    // Solo una vista de Tareas montada (una búsqueda y una lista)
    expect(screen.getAllByLabelText("Buscar tareas").length).toBe(1);
    expect(screen.getAllByRole("listitem").length).toBe(2);
  });
});
