import type { Todo } from '../types/todo'
import { TodoItem } from './TodoItem'

interface TodoListProps {
  visibleTodos: Todo[]
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
  saveTodo: (id: string, draft: Todo) => boolean
}

export const TodoList: React.FC<TodoListProps> = ({ visibleTodos, toggleTodo, removeTodo, saveTodo }) => {
  if (visibleTodos.length === 0) {
    return <p className="empty-state">No hay tareas. Agrega tu primera tarea arriba.</p>
  }

  return (
    <ul className="task-list">
      {visibleTodos.map((todo: Todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          toggleTodo={toggleTodo}
          removeTodo={removeTodo}
          saveTodo={saveTodo}
        />
      ))}
    </ul>
  )
}
