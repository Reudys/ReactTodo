import type { Todo, Priority, Category } from '../types/todo'
import { TodoItem } from './TodoItem'

interface TodoListProps {
  visibleTodos: Todo[]
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
  updateTodo: (id: string, text: string) => void
  setTodoPriority: (id: string, priority: Priority) => void
  setDeadline: (id: string, deadline: string | null) => void
  setCategory: (id: string, category: Category) => void
}

export const TodoList: React.FC<TodoListProps> = ({ visibleTodos, toggleTodo, removeTodo, updateTodo, setTodoPriority, setDeadline, setCategory }) => {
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
          updateTodo={updateTodo}
          setTodoPriority={setTodoPriority}
          setDeadline={setDeadline}
          setCategory={setCategory}
        />
      ))}
    </ul>
  )
}