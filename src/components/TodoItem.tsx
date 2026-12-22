import { useState } from 'react'

import type { Todo, Priority, Category } from '../types/todo'
import { CATEGORIES } from '../types/todo'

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
 * Indica si la tarea está vencida: pendiente, con fecha límite
 * y la fecha límite es anterior al día actual (comparación por día).
 * El parámetro `today` permite fijar el día actual en pruebas.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function isTaskOverdue(todo: Todo, today: string = getTodayDateString()): boolean {
  if (todo.completed) return false
  if (todo.deadline === null) return false
  return todo.deadline < today
}

/**
 * Formatea una fecha "YYYY-MM-DD" como "DD/MM/YYYY".
 */
// eslint-disable-next-line react-refresh/only-export-components
export function formatDeadline(deadline: string): string {
  const [y, m, d] = deadline.split('-')
  return `${d}/${m}/${y}`
}

interface TodoItemProps {
  todo: Todo
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
  updateTodo: (id: string, text: string) => void
  setTodoPriority: (id: string, priority: Priority) => void
  setDeadline: (id: string, deadline: string | null) => void
  setCategory: (id: string, category: Category) => void
}

export const TodoItem: React.FC<TodoItemProps> = ({ todo, toggleTodo, removeTodo, updateTodo, setTodoPriority, setDeadline, setCategory }) => {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(todo.text)
  const [editError, setEditError] = useState(false)

  const startEditing = () => {
    setDraft(todo.text)
    setEditError(false)
    setIsEditing(true)
  }

  const handleSave = () => {
    const trimmed = draft.trim()
    if (!trimmed) {
      setEditError(true)
      return
    }
    setEditError(false)
    updateTodo(todo.id, trimmed)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditError(false)
    setDraft(todo.text)
  }

  return (
    <li className="task-item">
      <div className="task-content">
        {isEditing ? (
          <input
            className="task-edit-input"
            type="text"
            aria-label="Editar texto de la tarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        ) : (
          <span className={todo.completed ? 'task-text completed' : 'task-text'}>
            {todo.text}
          </span>
        )}
        {isEditing && editError && (
          <span className="task-edit-error">El texto de la tarea no puede estar vacío.</span>
        )}
        <small className="task-meta">{new Date(todo.createdAt).toLocaleDateString()}</small>
        <div className="task-priority">
          <span
            className={`task-priority-indicator ${todo.priority ?? 'none'}`}
          >
            {todo.priority === null ? 'Sin prioridad' : todo.priority === 'low' ? 'Baja' : todo.priority === 'medium' ? 'Media' : 'Alta'}
          </span>
          <select
            className="task-priority-select"
            aria-label={`Prioridad de la tarea: ${todo.text}`}
            value={todo.priority ?? ''}
            onChange={(e) => {
              const value = e.target.value
              setTodoPriority(todo.id, value === '' ? null : (value as Priority))
            }}
          >
            <option value="">Sin prioridad</option>
            <option value="low">Baja</option>
            <option value="medium">Media</option>
            <option value="high">Alta</option>
          </select>
        </div>
        <div className="task-category">
          <span className="task-category-indicator">
            {todo.category === null ? 'Sin categoría' : CATEGORIES.find((c) => c.value === todo.category)?.label ?? todo.category}
          </span>
          <select
            className="task-category-select"
            aria-label={`Categoría de la tarea: ${todo.text}`}
            value={todo.category ?? ''}
            onChange={(e) => {
              const value = e.target.value
              setCategory(todo.id, value === '' ? null : (value as Category))
            }}
          >
            <option value="">Sin categoría</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
        <div className="task-deadline">
          {todo.deadline !== null && (
            <small className="task-deadline-text">Fecha límite: {formatDeadline(todo.deadline)}</small>
          )}
          {!todo.completed && todo.deadline !== null && isTaskOverdue(todo) && (
            <span className="task-deadline-overdue">Vencida</span>
          )}
          <input
            type="date"
            className="task-deadline-input"
            aria-label={`Fecha límite de la tarea: ${todo.text}`}
            value={todo.deadline ?? ''}
            onChange={(e) => {
              const value = e.target.value
              setDeadline(todo.id, value === '' ? null : value)
            }}
          />
          {todo.deadline !== null && (
            <button
              className="task-quitar-deadline"
              type="button"
              onClick={() => setDeadline(todo.id, null)}
            >
              Quitar fecha
            </button>
          )}
        </div>
      </div>
      <div className="task-actions">
        {isEditing ? (
          <>
            <button
              className="task-action-btn save"
              type="button"
              onClick={handleSave}
            >
              Guardar
            </button>
            <button
              className="task-action-btn cancel"
              type="button"
              onClick={handleCancel}
            >
              Cancelar
            </button>
          </>
        ) : todo.completed ? (
          <button
            className="task-action-btn undo"
            type="button"
            onClick={() => toggleTodo(todo.id)}
          >
            Deshacer
          </button>
        ) : (
          <button
            className="task-action-btn done"
            type="button"
            onClick={() => toggleTodo(todo.id)}
          >
            Completar
          </button>
        )}
        {!isEditing && (
          <button
            className="task-action-btn edit"
            type="button"
            onClick={startEditing}
          >
            Editar
          </button>
        )}
        <button
          className="task-action-btn delete"
          type="button"
          onClick={() => removeTodo(todo.id)}
        >
          Eliminar
        </button>
      </div>
    </li>
  )
}