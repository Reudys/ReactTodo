import type { Todo } from '../types/todo'
import { isTaskOverdue } from '../lib/deadline'

export interface DailyCount {
  day: string
  count: number
}

/**
 * Estadísticas calculadas a partir del array de tareas actual.
 * `totalCreated` y `dailyCounts` reflejan las tareas que existen
 * en el array (no incluyen tareas eliminadas).
 */
export interface Stats {
  total: number
  completed: number
  pending: number
  completionPercentage: number
  byPriority: {
    high: number
    medium: number
    low: number
    none: number
  }
  byCategory: {
    trabajo: number
    personal: number
    estudios: number
    hogar: number
    none: number
  }
  overdue: number
  dueToday: number
  upcoming: number
  totalCreated: number
  activeDays: number
  averageCreatedPerActiveDay: number
  dailyCounts: DailyCount[]
}

// Las fechas se agrupan usando la zona horaria local del entorno (Date).
// El "día actual" (today) también se determina en la zona horaria local.

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getTodayString(): string {
  return formatLocalDateKey(new Date())
}

function createdAtDayKey(createdAt: number): string {
  return formatLocalDateKey(new Date(createdAt))
}

/**
 * Calcula estadísticas a partir de un array de tareas.
 * La función es pura: no modifica el array original ni los objetos.
 * Las estadísticas se calculan sobre todas las tareas, sin aplicar filtros.
 * `totalCreated` y `dailyCounts` se basan en las tareas que existen en
 * el array (no incluyen tareas eliminadas).
 */
export function computeStats(todos: Todo[], today: string = getTodayString()): Stats {
  let total = 0
  let completed = 0
  let high = 0
  let medium = 0
  let low = 0
  let nonePriority = 0
  let trabajo = 0
  let personal = 0
  let estudios = 0
  let hogar = 0
  let noneCategory = 0
  let overdue = 0
  let dueToday = 0
  let upcoming = 0

  const dayCounts = new Map<string, number>()

  for (const todo of todos) {
    total += 1
    if (todo.completed) {
      completed += 1
    }

    if (todo.priority === 'high') {
      high += 1
    } else if (todo.priority === 'medium') {
      medium += 1
    } else if (todo.priority === 'low') {
      low += 1
    } else {
      nonePriority += 1
    }

    if (todo.category === 'trabajo') {
      trabajo += 1
    } else if (todo.category === 'personal') {
      personal += 1
    } else if (todo.category === 'estudios') {
      estudios += 1
    } else if (todo.category === 'hogar') {
      hogar += 1
    } else {
      noneCategory += 1
    }

    if (!todo.completed && todo.deadline !== null) {
      if (isTaskOverdue(todo, today)) {
        overdue += 1
      } else if (todo.deadline === today) {
        dueToday += 1
      } else {
        upcoming += 1
      }
    }

    const day = createdAtDayKey(todo.createdAt)
    dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1)
  }

  const pending = total - completed
  const completionPercentage = total === 0 ? 0 : (completed / total) * 100
  const totalCreated = total
  const activeDays = dayCounts.size
  const averageCreatedPerActiveDay = activeDays === 0 ? 0 : totalCreated / activeDays
  const dailyCounts: DailyCount[] = Array.from(dayCounts.entries())
    .map(([day, count]) => ({ day, count }))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))

  return {
    total,
    completed,
    pending,
    completionPercentage,
    byPriority: { high, medium, low, none: nonePriority },
    byCategory: { trabajo, personal, estudios, hogar, none: noneCategory },
    overdue,
    dueToday,
    upcoming,
    totalCreated,
    activeDays,
    averageCreatedPerActiveDay,
    dailyCounts,
  }
}
