import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { TodoFilter } from "./TodoFilter";
import type { Category } from "../types/todo";

afterEach(cleanup);

describe("Búsqueda y ordenamiento en el filtro", () => {
  it("El input de búsqueda está presente con aria-label 'Buscar tareas'", () => {
    render(
      <TodoFilter
        filter="all"
        onFilterChange={vi.fn()}
        categoryFilter={'all' as Category | 'all'}
        onCategoryFilterChange={vi.fn()}
        searchQuery=""
        onSearchQueryChange={vi.fn()}
        sortMode="original"
        onSortModeChange={vi.fn()}
      />
    );
    expect(screen.getByLabelText("Buscar tareas")).toBeInTheDocument();
  });

  it("Escribir en el input llama a onSearchQueryChange con el valor", () => {
    const onSearchQueryChange = vi.fn();
    render(
      <TodoFilter
        filter="all"
        onFilterChange={vi.fn()}
        categoryFilter={'all' as Category | 'all'}
        onCategoryFilterChange={vi.fn()}
        searchQuery=""
        onSearchQueryChange={onSearchQueryChange}
        sortMode="original"
        onSortModeChange={vi.fn()}
      />
    );
    const input = screen.getByLabelText("Buscar tareas");
    fireEvent.change(input, { target: { value: "leche" } });
    expect(onSearchQueryChange).toHaveBeenCalledWith("leche");
  });

  it("El select de ordenamiento tiene las opciones correctas", () => {
    render(
      <TodoFilter
        filter="all"
        onFilterChange={vi.fn()}
        categoryFilter={'all' as Category | 'all'}
        onCategoryFilterChange={vi.fn()}
        searchQuery=""
        onSearchQueryChange={vi.fn()}
        sortMode="original"
        onSortModeChange={vi.fn()}
      />
    );
    const select = screen.getByLabelText("Ordenar tareas");
    const options = within(select).getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([
      "Orden original",
      "Más recientes primero",
      "Más antiguas primero",
      "Fecha límite más próxima",
      "Fecha límite más lejana",
      "Prioridad",
    ]);
  });

  it("Cambiar el select de ordenamiento llama a onSortModeChange", () => {
    const onSortModeChange = vi.fn();
    render(
      <TodoFilter
        filter="all"
        onFilterChange={vi.fn()}
        categoryFilter={'all' as Category | 'all'}
        onCategoryFilterChange={vi.fn()}
        searchQuery=""
        onSearchQueryChange={vi.fn()}
        sortMode="original"
        onSortModeChange={onSortModeChange}
      />
    );
    const select = screen.getByLabelText("Ordenar tareas");
    fireEvent.change(select, { target: { value: "recent" } });
    expect(onSortModeChange).toHaveBeenCalledWith("recent");
  });
});
