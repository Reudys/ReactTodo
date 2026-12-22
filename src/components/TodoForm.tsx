import * as React from 'react'

interface TodoFormProps {
  addTodo: (text: string) => void
}

export const TodoForm: React.FC<TodoFormProps> = ({ addTodo }) => {
  const [text, setText] = React.useState<string>('')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    addTodo(text)
    setText('')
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
          <button type="submit">
            Agregar
          </button>
        </div>
      </div>
    </form>
  )
}
