import { useMemo } from 'react'

import { useTodos } from './hooks/useTodos'
import { computeStats } from './hooks/useStats'
import { TodoForm } from './components/TodoForm'
import { TodoList } from './components/TodoList'
import { TodoFilter } from './components/TodoFilter'
import { TodoStats } from './components/TodoStats'

function App() {
  const {
    visibleTodos,
    addTodo,
    toggleTodo,
    removeTodo,
    updateTodo,
    setTodoPriority,
    setDeadline,
    setCategory,
    filter,
    setFilter,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    sortMode,
    setSortMode,
    todos,
    storageStatus,
  } = useTodos()

  const stats = useMemo(() => computeStats(todos), [todos])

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

      <TodoStats stats={stats} />

      <TodoForm addTodo={addTodo} />

      <TodoFilter
        filter={filter}
        onFilterChange={setFilter}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        sortMode={sortMode}
        onSortModeChange={setSortMode}
      />

      <TodoList
        visibleTodos={visibleTodos}
        toggleTodo={toggleTodo}
        removeTodo={removeTodo}
        updateTodo={updateTodo}
        setTodoPriority={setTodoPriority}
        setDeadline={setDeadline}
        setCategory={setCategory}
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
