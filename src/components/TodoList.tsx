import type { Todo } from '../types/todo'
import { TodoItem } from './TodoItem'

interface TodoListProps {
  visibleTodos: Todo[]
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
}

export const TodoList: React.FC<TodoListProps> = ({ visibleTodos, toggleTodo, removeTodo }) => {
  if (visibleTodos.length === 0) {
    return <p style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>No hay tareas. Agrega tu primera tarea arriba.</p>
  }

  return (
    <ul style={{
      listStyle: 'none',
      padding: 0,
      margin: 0,
    }}>
      {visibleTodos.map((todo: Todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          toggleTodo={toggleTodo}
          removeTodo={removeTodo}
        />
      ))}
    </ul>
  )
}