import { useMemo, useState } from 'react'

import type { Priority, Category } from './types/todo'

import { useTodos } from './hooks/useTodos'
import { computeStats } from './hooks/useStats'
import { TodoForm } from './components/TodoForm'
import { TodoList } from './components/TodoList'
import { TodoFilter } from './components/TodoFilter'
import { TodoStats } from './components/TodoStats'

type Section = 'tasks' | 'create' | 'stats'

const NAV_ITEMS: Array<{ id: Section; label: string }> = [
  { id: 'tasks', label: 'Tareas' },
  { id: 'create', label: 'Crear' },
  { id: 'stats', label: 'Estadísticas' },
]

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

  const [activeSection, setActiveSection] = useState<Section>('tasks')

  const activeSectionItem = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0]

  const stats = useMemo(() => computeStats(todos), [todos])

  const handleAddTodo = (text: string, priority?: Priority, deadline?: string | null, deadlineHour?: string | null, category?: Category) => {
    addTodo(text, priority, deadline, deadlineHour ?? null, category)
    setActiveSection('tasks')
  }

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

      <nav className="app-nav" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={activeSection === item.id ? 'app-nav-button active' : 'app-nav-button'}
            aria-current={activeSection === item.id ? 'page' : undefined}
            onClick={() => setActiveSection(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="section-divider" aria-hidden="true" />

      <h2 className="section-title">{activeSectionItem.label}</h2>

      {activeSection === 'tasks' && (
        <>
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
        </>
      )}

      {activeSection === 'create' && (
        <TodoForm
          addTodo={handleAddTodo}
          onCancel={() => setActiveSection('tasks')}
        />
      )}

      {activeSection === 'stats' && (
        <TodoStats stats={stats} />
      )}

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
