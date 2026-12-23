import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { TodoStats } from "./TodoStats";
import type { Stats } from "../hooks/useStats";

afterEach(cleanup);

const sampleStats: Stats = {
  total: 7,
  completed: 3,
  pending: 4,
  completionPercentage: (3 / 7) * 100,
  byPriority: { high: 2, medium: 2, low: 2, none: 1 },
  byCategory: { trabajo: 2, personal: 2, estudios: 2, hogar: 1, none: 0 },
  overdue: 1,
  dueToday: 1,
  upcoming: 1,
  totalCreated: 7,
  activeDays: 2,
  averageCreatedPerActiveDay: 3.5,
  dailyCounts: [
    { day: "2026-12-20", count: 5 },
    { day: "2026-12-21", count: 2 },
  ],
};

const emptyStats: Stats = {
  total: 0,
  completed: 0,
  pending: 0,
  completionPercentage: 0,
  byPriority: { high: 0, medium: 0, low: 0, none: 0 },
  byCategory: { trabajo: 0, personal: 0, estudios: 0, hogar: 0, none: 0 },
  overdue: 0,
  dueToday: 0,
  upcoming: 0,
  totalCreated: 0,
  activeDays: 0,
  averageCreatedPerActiveDay: 0,
  dailyCounts: [],
};

const percentSample: Stats = {
  total: 5,
  completed: 2,
  pending: 3,
  completionPercentage: (2 / 5) * 100,
  byPriority: { high: 2, medium: 1, low: 1, none: 1 },
  byCategory: { trabajo: 2, personal: 1, estudios: 1, hogar: 1, none: 0 },
  overdue: 0,
  dueToday: 0,
  upcoming: 0,
  totalCreated: 5,
  activeDays: 1,
  averageCreatedPerActiveDay: 5,
  dailyCounts: [
    { day: "2026-12-20", count: 5 },
    { day: "2026-12-21", count: 2 },
  ],
};

const expectedSectionTitles = [
  "Resumen",
  "Actividad",
  "Prioridades",
  "Categorías",
  "Fechas límite",
  "Productividad",
];

const getCardValue = (label: string): string => {
  const labelEl = screen.getByText(label);
  const card = labelEl.closest(".stat-card");
  if (!card) throw new Error(`No se encontró la tarjeta para ${label}`);
  const numberEl = card.querySelector(".number");
  if (!numberEl) throw new Error(`No se encontró el número para ${label}`);
  return numberEl.textContent ?? "";
};

const getBarFillWidth = (label: string): string => {
  const labelEl = screen.getByText(label);
  const card = labelEl.closest(".stat-card");
  if (!card) throw new Error(`No se encontró la tarjeta para ${label}`);
  const fill = card.querySelector(".stat-card-bar-fill");
  if (!fill) throw new Error(`No se encontró la barra de progreso de ${label}`);
  return (fill as HTMLElement).style.width;
};

describe("TodoStats", () => {
  it("presenta los valores de las estadísticas", () => {
    render(<TodoStats stats={sampleStats} />);
    expect(getCardValue("Total de tareas")).toBe("7");
    expect(getCardValue("Completadas")).toBe("3");
    expect(getCardValue("Pendientes")).toBe("4");
    expect(getCardValue("Porcentaje de finalización")).toBe(
      String(sampleStats.completionPercentage)
    );
    expect(getCardValue("2026-12-20")).toBe("5");
    expect(getCardValue("2026-12-21")).toBe("2");
    expect(getCardValue("Alta")).toBe("2");
    expect(getCardValue("Media")).toBe("2");
    expect(getCardValue("Baja")).toBe("2");
    expect(getCardValue("Sin prioridad")).toBe("1");
    expect(getCardValue("Trabajo")).toBe("2");
    expect(getCardValue("Personal")).toBe("2");
    expect(getCardValue("Estudios")).toBe("2");
    expect(getCardValue("Hogar")).toBe("1");
    expect(getCardValue("Sin categoría")).toBe("0");
    expect(getCardValue("Vencidas")).toBe("1");
    expect(getCardValue("Vencen hoy")).toBe("1");
    expect(getCardValue("Próximas a vencer")).toBe("1");
    expect(getCardValue("Días activos")).toBe("2");
    expect(getCardValue("Promedio por día activo")).toBe("3.5");
    // «Tareas actuales» fue eliminada (redundante con «Total de tareas»)
    expect(screen.queryByText("Tareas actuales")).not.toBeInTheDocument();
  });

  it("usa roles semánticos de lista", () => {
    render(<TodoStats stats={sampleStats} />);
    const lists = screen.getAllByRole("list");
    // Una lista por sección (6 secciones)
    expect(lists.length).toBe(6);
    const listItems = screen.getAllByRole("listitem");
    // 4 (Resumen) + 2 (Actividad) + 4 (Prioridades) + 5 (Categorías) + 3 (Fechas) + 2 (Productividad) = 20
    expect(listItems.length).toBe(20);
  });

  it("muestra barras solo en Actividad y Prioridades, con porcentajes reales", () => {
    render(<TodoStats stats={percentSample} />);
    // 2 días de actividad + 4 niveles de prioridad = 6 barras
    expect(document.querySelectorAll(".stat-card-bar").length).toBe(6);
    // 2 de 5 = 40% (día con count 2, máximo 5)
    expect(getBarFillWidth("2026-12-21")).toBe("40%");
    // count 5 de max 5 = 100%
    expect(getBarFillWidth("2026-12-20")).toBe("100%");
    // Alta: 2 de total 5 = 40%
    expect(getBarFillWidth("Alta")).toBe("40%");
    // Resumen, Categorías, Fechas límite y Productividad no tienen barras
    const totalCard = screen.getByText("Total de tareas").closest(".stat-card");
    expect(totalCard?.querySelector(".stat-card-bar")).toBeNull();
    const trabajoCard = screen.getByText("Trabajo").closest(".stat-card");
    expect(trabajoCard?.querySelector(".stat-card-bar")).toBeNull();
    const vencidasCard = screen.getByText("Vencidas").closest(".stat-card");
    expect(vencidasCard?.querySelector(".stat-card-bar")).toBeNull();
    const diasCard = screen.getByText("Días activos").closest(".stat-card");
    expect(diasCard?.querySelector(".stat-card-bar")).toBeNull();
    // La barra es decorativa: aria-hidden="true"
    const dayCard = screen.getByText("2026-12-21").closest(".stat-card");
    const bar = dayCard?.querySelector(".stat-card-bar");
    expect(bar).not.toBeNull();
    expect(bar?.getAttribute("aria-hidden")).toBe("true");
    // Ninguna barra tiene un ancho inválido (NaN/Infinity)
    const invalidWidths = document.querySelectorAll('[style*="NaN"],[style*="Infinity"]');
    expect(invalidWidths.length).toBe(0);
  });

  it("asocia cada sección con su encabezado mediante aria-labelledby", () => {
    const { container } = render(<TodoStats stats={sampleStats} />);
    const sections = container.querySelectorAll("section");
    expect(sections.length).toBe(6);
    const titles = Array.from(sections).map((s) => s.querySelector("h3")?.textContent ?? "");
    expect(titles).toEqual(expectedSectionTitles);
    const labelledIds: string[] = [];
    sections.forEach((section) => {
      const labelledBy = section.getAttribute("aria-labelledby") ?? "";
      const heading = document.getElementById(labelledBy);
      expect(heading).not.toBeNull();
      expect(heading?.tagName).toBe("H3");
      expect(heading?.id).toBe(labelledBy);
      expect(heading?.classList.contains("stats-section-title")).toBe(true);
      const sectionTitle = section.querySelector("h3")?.textContent ?? "";
      expect(heading?.textContent).toBe(sectionTitle);
      expect(expectedSectionTitles).toContain(sectionTitle);
      labelledIds.push(labelledBy);
    });
    // Identificadores únicos para los seis encabezados
    expect(new Set(labelledIds).size).toBe(6);
  });

  it("presenta estadísticas vacías sin rellenos de barra", () => {
    const { container } = render(<TodoStats stats={emptyStats} />);
    expect(getCardValue("Total de tareas")).toBe("0");
    expect(getCardValue("Completadas")).toBe("0");
    expect(getCardValue("Pendientes")).toBe("0");
    expect(getCardValue("Porcentaje de finalización")).toBe("0");
    expect(getCardValue("Días activos")).toBe("0");
    expect(getCardValue("Promedio por día activo")).toBe("0");
    expect(getCardValue("Alta")).toBe("0");
    expect(getCardValue("Media")).toBe("0");
    expect(getCardValue("Baja")).toBe("0");
    expect(getCardValue("Sin prioridad")).toBe("0");
    expect(getCardValue("Trabajo")).toBe("0");
    expect(getCardValue("Personal")).toBe("0");
    expect(getCardValue("Estudios")).toBe("0");
    expect(getCardValue("Hogar")).toBe("0");
    expect(getCardValue("Sin categoría")).toBe("0");
    expect(getCardValue("Vencidas")).toBe("0");
    expect(getCardValue("Vencen hoy")).toBe("0");
    expect(getCardValue("Próximas a vencer")).toBe("0");
    // Con total = 0 (barMax = 0) no se renderiza ninguna barra
    expect(container.querySelectorAll(".stat-card-bar").length).toBe(0);
    expect(container.querySelectorAll(".stat-card-bar-fill").length).toBe(0);
    expect(screen.queryByText("2026-12-20")).not.toBeInTheDocument();
  });
});

describe("límites de los porcentajes de las barras", () => {
  it("limita los valores negativos a 0%", () => {
    const negativePriorityStats: Stats = {
      ...sampleStats,
      byPriority: { high: -3, medium: 2, low: 2, none: 1 },
    };
    render(<TodoStats stats={negativePriorityStats} />);
    expect(getBarFillWidth("Alta")).toBe("0%");
  });

  it("limita los valores por encima del máximo a 100%", () => {
    const overMaxPriorityStats: Stats = {
      ...sampleStats,
      byPriority: { high: 9, medium: 2, low: 2, none: 1 },
    };
    render(<TodoStats stats={overMaxPriorityStats} />);
    expect(getBarFillWidth("Alta")).toBe("100%");
  });

  it("da 0% a los valores cero", () => {
    const zeroPriorityStats: Stats = {
      ...percentSample,
      byPriority: { high: 0, medium: 0, low: 0, none: 0 },
    };
    render(<TodoStats stats={zeroPriorityStats} />);
    expect(getBarFillWidth("Alta")).toBe("0%");
  });
});
