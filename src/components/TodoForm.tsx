import * as React from 'react'

import type { Priority, Category } from '../types/todo'
import { CATEGORIES } from '../types/todo'

interface TodoFormProps {
  addTodo: (text: string, priority?: Priority, deadline?: string | null, deadlineHour?: string | null, category?: Category) => void
  onCancel?: () => void
}

export const TodoForm: React.FC<TodoFormProps> = ({ addTodo, onCancel }) => {
  const [text, setText] = React.useState<string>('')
  const [priority, setPriority] = React.useState<Priority>(null)
  const [deadline, setDeadline] = React.useState<string>('')
  const [deadlineHour, setDeadlineHour] = React.useState<string>('')
  const [category, setCategory] = React.useState<Category>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value)
  }

  const handleDeadlineChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDeadline(e.target.value)
    if (e.target.value === '') {
      setDeadlineHour('')
    }
  }

  const handleDeadlineHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDeadlineHour(e.target.value)
  }

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    setCategory(value === '' ? null : (value as Category))
  }

  const handlePriorityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    setPriority(value === '' ? null : (value as Priority))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    addTodo(text, priority, deadline === '' ? null : deadline, deadlineHour === '' ? null : deadlineHour, category)
    setText('')
    setPriority(null)
    setDeadline('')
    setDeadlineHour('')
    setCategory(null)
  }

  return (
    <form className="add-task-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="todo-input" className="hint">
          Nueva tarea
        </label>
        <div className="input-wrapper">
          <input
            id="todo-input"
            type="text"
            value={text}
            onChange={handleChange}
            placeholder="Escribe una tarea..."
          />
        </div>
        <select
          id="todo-priority"
          className="priority-select"
          aria-label="Prioridad"
          value={priority ?? ''}
          onChange={handlePriorityChange}
        >
          <option value="">Sin prioridad</option>
          <option value="low">Baja</option>
          <option value="medium">Media</option>
          <option value="high">Alta</option>
        </select>
        <input
          id="todo-deadline"
          type="date"
          className="deadline-input"
          aria-label="Fecha límite"
          value={deadline}
          onChange={handleDeadlineChange}
        />
        {deadline !== '' && (
          <input
            type="time"
            className="deadline-hour-input"
            aria-label="Hora límite"
            value={deadlineHour}
            onChange={handleDeadlineHourChange}
          />
        )}
        <select
          id="todo-category"
          className="priority-select"
          aria-label="Categoría"
          value={category ?? ''}
          onChange={handleCategoryChange}
        >
          <option value="">Sin categoría</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <div className="form-actions">
          <button type="submit">
            Agregar
          </button>
          {onCancel && (
            <button type="button" onClick={onCancel}>
              Cancelar
            </button>
          )}
        </div>
      </div>
    </form>
  )
}
