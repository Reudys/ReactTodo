import { useTodos } from './hooks/useTodos'
import './App.css'
import { TodoForm } from './components/TodoForm'
import { TodoList } from './components/TodoList'
import { TodoFilter } from './components/TodoFilter'

function App() {
  const { visibleTodos, addTodo, toggleTodo, removeTodo, filter, setFilter, pendingCount } = useTodos()

  return (
    <main>
      <h1>Mi lista de tareas</h1>
      <div style={{ marginBottom: '1.5rem' }}>
        <span style={{ marginRight: '1rem', fontWeight: 'bold' }}>Tareas pendientes: {pendingCount}</span>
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