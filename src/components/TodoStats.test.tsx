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

const getCardValue = (label: string): string => {
  const labelEl = screen.getByText(label);
  const card = labelEl.closest(".stat-card");
  if (!card) throw new Error(`No se encontró la tarjeta para ${label}`);
  const numberEl = card.querySelector(".number");
  if (!numberEl) throw new Error(`No se encontró el número para ${label}`);
  return numberEl.textContent ?? "";
};

describe("TodoStats", () => {
  it("presenta los valores de las estadísticas", () => {
    const { container } = render(<TodoStats stats={sampleStats} />);
    expect(container.querySelector(".stats-summary")).not.toBeNull();
    expect(screen.getByText("Total de tareas")).toBeInTheDocument();
    expect(getCardValue("Total de tareas")).toBe("7");
    expect(getCardValue("Completadas")).toBe("3");
    expect(getCardValue("Pendientes")).toBe("4");
    expect(getCardValue("Porcentaje de finalización")).toBe(String(sampleStats.completionPercentage));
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
    expect(getCardValue("Tareas actuales")).toBe("7");
    expect(getCardValue("Promedio por día activo")).toBe("3.5");
    expect(getCardValue("2026-12-20")).toBe("5");
    expect(getCardValue("2026-12-21")).toBe("2");
  });

  it("usa roles semánticos de lista", () => {
    render(<TodoStats stats={sampleStats} />);
    expect(screen.getByRole("list")).toBeInTheDocument();
    const listItems = screen.getAllByRole("listitem");
    // 18 métricas fijas + 2 entradas de dailyCounts
    expect(listItems.length).toBe(20);
  });

  it("presenta estadísticas vacías", () => {
    render(<TodoStats stats={emptyStats} />);
    expect(getCardValue("Total de tareas")).toBe("0");
    expect(getCardValue("Completadas")).toBe("0");
    expect(getCardValue("Pendientes")).toBe("0");
    expect(getCardValue("Porcentaje de finalización")).toBe("0");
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
    expect(getCardValue("Tareas actuales")).toBe("0");
    expect(getCardValue("Promedio por día activo")).toBe("0");
    expect(screen.queryByText("2026-12-20")).not.toBeInTheDocument();
    expect(screen.queryByText("2026-12-21")).not.toBeInTheDocument();
  });
});
