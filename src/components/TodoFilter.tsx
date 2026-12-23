import type { Filter, Category, SortMode } from '../types/todo'
import { CATEGORIES } from '../types/todo'

interface TodoFilterProps {
  filter: Filter
  onFilterChange: (newFilter: Filter) => void
  categoryFilter: Category | 'all'
  onCategoryFilterChange: (filter: Category | 'all') => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  sortMode: SortMode
  onSortModeChange: (mode: SortMode) => void
}

export const TodoFilter: React.FC<TodoFilterProps> = ({ filter, onFilterChange, categoryFilter, onCategoryFilterChange, searchQuery, onSearchQueryChange, sortMode, onSortModeChange }) => {
  return (
    <div className="todo-filter">
      <button
        onClick={() => onFilterChange('all')}
        className="filter-button"
        aria-label="Ver todas las tareas"
        aria-pressed={filter === 'all'}
      >
        Todas
      </button>
      <button
        onClick={() => onFilterChange('active')}
        className="filter-button"
        aria-label="Ver tareas pendientes"
        aria-pressed={filter === 'active'}
      >
        Pendientes
      </button>
      <button
        onClick={() => onFilterChange('completed')}
        className="filter-button"
        aria-label="Ver tareas completadas"
        aria-pressed={filter === 'completed'}
      >
        Completadas
      </button>
      <select
        aria-label="Filtrar por categoría"
        className="filter-select"
        value={categoryFilter === 'all' ? 'all' : categoryFilter ?? ''}
        onChange={(e) => {
          const value = e.target.value
          if (value === 'all') {
            onCategoryFilterChange('all')
          } else if (value === '') {
            onCategoryFilterChange(null)
          } else {
            onCategoryFilterChange(value as Category)
          }
        }}
      >
        <option value="all">Todas las categorías</option>
        {CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>{c.label}</option>
        ))}
        <option value="">Sin categoría</option>
      </select>
      <input
        type="text"
        aria-label="Buscar tareas"
        placeholder="Buscar tareas..."
        className="filter-input"
        value={searchQuery}
        onChange={(e) => onSearchQueryChange(e.target.value)}
      />
      <select
        aria-label="Ordenar tareas"
        className="filter-select"
        value={sortMode}
        onChange={(e) => onSortModeChange(e.target.value as SortMode)}
      >
        <option value="original">Orden original</option>
        <option value="recent">Más recientes primero</option>
        <option value="oldest">Más antiguas primero</option>
        <option value="deadline_asc">Fecha límite más próxima</option>
        <option value="deadline_desc">Fecha límite más lejana</option>
        <option value="priority">Prioridad</option>
      </select>
    </div>
  )
}
