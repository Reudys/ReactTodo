import { useTodos } from './hooks/useTodos'
import { TodoForm } from './components/TodoForm'
import { TodoList } from './components/TodoList'
import { TodoFilter } from './components/TodoFilter'

function App() {
  const {
    visibleTodos,
    addTodo,
    toggleTodo,
    removeTodo,
    filter,
    setFilter,
    pendingCount,
    storageStatus,
  } = useTodos()

  const storageStatusMap = {
    empty: 'Almacenamiento vacío',
    valid: 'Datos guardados',
    invalid: 'Datos inválidos',
    unavailable: 'Sin persistencia',
  } as const

  return (
    <main>
      <header className="app-header">
        <h1>Warm Notes</h1>
        <p>Mi lista de tareas personales</p>
      </header>

      <div className="stats-summary">
        <div className="stat-card pending">
          <span className="number">{pendingCount}</span>
          <span className="label">Tareas pendientes</span>
        </div>
      </div>

      <TodoForm addTodo={addTodo} />

      <TodoFilter filter={filter} onFilterChange={setFilter} />

      <TodoList
        visibleTodos={visibleTodos}
        toggleTodo={toggleTodo}
        removeTodo={removeTodo}
      />

      <div
        className="storage-indicator"
        {...{ status: storageStatus }}
        aria-live="polite"
      >
        <span className="dot" aria-hidden="true" />
        {storageStatusMap[storageStatus]}
      </div>
    </main>
  )
}

export default App
