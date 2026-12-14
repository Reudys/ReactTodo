import type { Todo } from '../types/todo'

interface TodoItemProps {
  todo: Todo
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
}

export const TodoItem: React.FC<TodoItemProps> = ({ todo, toggleTodo, removeTodo }) => {
  return (
    <li key={todo.id} style={{ marginBottom: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid #eee' }}>
      <span
        style={{
          textDecoration: todo.completed ? 'line-through' : 'none',
          opacity: todo.completed ? 0.6 : 1,
          cursor: 'pointer',
        }}
      >
        {todo.text}
      </span>
      <small style={{ color: '#666' }}>{new Date(todo.createdAt).toLocaleDateString()}</small>
      <div style={{ marginTop: '0.25rem', display: 'flex', gap: '0.5rem' }}>
        <button
          onClick={() => toggleTodo(todo.id)}
          style={{
            padding: '0.2rem 0.5rem',
            background: '#4caf50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '0.75rem',
          }}
          title="Marcar como completada/pendiente"
        >
          {todo.completed ? 'Deshacer' : 'Completar'}
        </button>
        <button
          onClick={() => removeTodo(todo.id)}
          style={{
            padding: '0.2rem 0.5rem',
            background: '#f44336',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '0.75rem',
          }}
          title="Eliminar tarea"
        >
          Eliminar
        </button>
      </div>
    </li>
  )
}