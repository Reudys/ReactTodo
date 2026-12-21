import { useTodos } from './hooks/useTodos'
import './App.css'
import { TodoForm } from './components/TodoForm'
import { TodoList } from './components/TodoList'
import { TodoFilter } from './components/TodoFilter'

function App() {
  const { visibleTodos, addTodo, toggleTodo, removeTodo, filter, setFilter, pendingCount, storageStatus } = useTodos()

  // Mapeo de estados de almacenamiento a mensajes y styles
  // Refleja el resultado real de las operaciones de persistencia
  const statusMap: Record<'empty' | 'valid' | 'invalid' | 'unavailable', {
    text: string,
    color: string,
    fontSize: string,
  }> = {
    empty: { text: 'Almacenamiento vacío', color: '#666', fontSize: '0.65rem' },
    valid: { text: 'Datos guardados', color: '#4caf50', fontSize: '0.65rem' },
    invalid: { text: 'Datos inválidos', color: '#f44336', fontSize: '0.65rem' },
    unavailable: { text: 'Sin persistencia', color: '#f44336', fontSize: '0.65rem' },
  }

  const status = statusMap[storageStatus]

  return (
    <main>
      <h1>Mi lista de tareas</h1>
      <div style={{ marginBottom: '1.5rem' }}>
        <span style={{ marginRight: '1rem', fontWeight: 'bold' }}>Tareas pendientes: {pendingCount}</span>
        <span style={{ marginLeft: '1rem', fontSize: status.fontSize, color: status.color, whiteSpace: 'nowrap' }} aria-live="polite" aria-label={status.text}>
          {status.text}
        </span>
        <TodoFilter filter={filter} onFilterChange={setFilter} />
      </div>
      <TodoForm addTodo={addTodo} />
      <TodoList
        visibleTodos={visibleTodos}
        toggleTodo={toggleTodo}
        removeTodo={removeTodo}
      />
    </main>
  )
}

export default App