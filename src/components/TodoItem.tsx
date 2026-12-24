import { useState } from 'react'

import type { Todo, Priority, Category } from '../types/todo'
import { CATEGORIES } from '../types/todo'
import { isTaskOverdue } from '../lib/deadline'

/**
 * Formatea una fecha "YYYY-MM-DD" como "DD/MM/YYYY".
 */
// eslint-disable-next-line react-refresh/only-export-components
export function formatDeadline(deadline: string, hour?: string | null): string {
  const [y, m, d] = deadline.split('-')
  const datePart = `${d}/${m}/${y}`
  if (hour == null || hour === '') {
    return datePart
  }
  return `${datePart}, ${hour}`
}

interface TodoItemProps {
  todo: Todo
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
  saveTodo: (id: string, draft: Todo) => boolean
}

export const TodoItem: React.FC<TodoItemProps> = ({ todo, toggleTodo, removeTodo, saveTodo }) => {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState<Todo | null>(null)
  const [editError, setEditError] = useState(false)

  const startEditing = () => {
    setDraft({ ...todo })
    setEditError(false)
    setIsEditing(true)
  }

  const handleSave = () => {
    if (!draft) return
    const trimmed = draft.text.trim()
    if (!trimmed) {
      setEditError(true)
      return
    }
    setEditError(false)
    const ok = saveTodo(todo.id, draft)
    if (ok) {
      setIsEditing(false)
      setDraft(null)
    }
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditError(false)
    setDraft(null)
  }

  return (
    <li className="task-item">
      <div className="task-content">
        {isEditing && draft ? (
          <input
            className="task-edit-input"
            type="text"
            aria-label="Editar texto de la tarea"
            value={draft.text}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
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
          {isEditing && draft && (
            <select
              className="task-priority-select"
              aria-label={`Prioridad de la tarea: ${todo.text}`}
              value={draft.priority ?? ''}
              onChange={(e) => {
                const value = e.target.value
                setDraft({ ...draft, priority: value === '' ? null : (value as Priority) })
              }}
            >
              <option value="">Sin prioridad</option>
              <option value="low">Baja</option>
              <option value="medium">Media</option>
              <option value="high">Alta</option>
            </select>
          )}
        </div>
        <div className="task-category">
          <span className="task-category-indicator">
            {todo.category === null ? 'Sin categoría' : CATEGORIES.find((c) => c.value === todo.category)?.label ?? todo.category}
          </span>
          {isEditing && draft && (
            <select
              className="task-category-select"
              aria-label={`Categoría de la tarea: ${todo.text}`}
              value={draft.category ?? ''}
              onChange={(e) => {
                const value = e.target.value
                setDraft({ ...draft, category: value === '' ? null : (value as Category) })
              }}
            >
              <option value="">Sin categoría</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          )}
        </div>
        <div className="task-deadline">
          {todo.deadline !== null && (
            <small className="task-deadline-text">Fecha límite: {formatDeadline(todo.deadline, todo.deadlineHour ?? null)}</small>
          )}
          {!todo.completed && todo.deadline !== null && isTaskOverdue(todo) && (
            <span className="task-deadline-overdue">Vencida</span>
          )}
          {isEditing && draft && (
            <>
              <input
                type="date"
                className="task-deadline-input"
                aria-label={`Fecha límite de la tarea: ${todo.text}`}
                value={draft.deadline ?? ''}
                onChange={(e) => {
                  const value = e.target.value
                  if (value === '') {
                    setDraft({ ...draft, deadline: null, deadlineHour: null })
                  } else {
                    setDraft({ ...draft, deadline: value })
                  }
                }}
              />
              {draft.deadline !== null && (
                <input
                  type="time"
                  className="task-deadline-hour-input"
                  aria-label={`Hora límite de la tarea: ${todo.text}`}
                  value={draft.deadlineHour ?? ''}
                  onChange={(e) => {
                    const value = e.target.value
                    setDraft({ ...draft, deadlineHour: value === '' ? null : value })
                  }}
                />
              )}
              {draft.deadline !== null && (
                <button
                  className="task-quitar-deadline"
                  type="button"
                  onClick={() => {
                    setDraft({ ...draft, deadline: null, deadlineHour: null })
                  }}
                >
                  Quitar fecha
                </button>
              )}
            </>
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
