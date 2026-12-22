import type { Todo } from '../types/todo'

interface TodoItemProps {
  todo: Todo
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
}

export const TodoItem: React.FC<TodoItemProps> = ({ todo, toggleTodo, removeTodo }) => {
  return (
    <li className="task-item">
      <div className="task-content">
        <span className={todo.completed ? 'task-text completed' : 'task-text'}>
          {todo.text}
        </span>
        <small className="task-meta">{new Date(todo.createdAt).toLocaleDateString()}</small>
      </div>
      <div className="task-actions">
        {todo.completed ? (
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