import type { Todo } from '../types/todo'

/**
 * Devuelve el día actual como "YYYY-MM-DD", usando componentes locales.
 */
function getTodayDateString(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Devuelve la hora actual como "HH:mm", usando componentes locales.
 */
function getCurrentHourString(): string {
  const now = new Date()
  const h = String(now.getHours()).padStart(2, '0')
  const m = String(now.getMinutes()).padStart(2, '0')
  return `${h}:${m}`
}

/**
 * Indica si la tarea está vencida: pendiente, con fecha límite
 * y la fecha límite es anterior al día actual (comparación por día).
 * Si la fecha límite es el día actual, la tarea se considera vencida
 * cuando la hora actual es posterior a la hora límite.
 * El parámetro `today` permite fijar el día actual en pruebas.
 */
export function isTaskOverdue(todo: Todo, today: string = getTodayDateString()): boolean {
  if (todo.completed) return false
  if (todo.deadline === null) return false
  if (todo.deadline < today) return true
  if (todo.deadline > today) return false
  const hour = todo.deadlineHour ?? null
  if (hour === null) return false
  return hour < getCurrentHourString()
}
