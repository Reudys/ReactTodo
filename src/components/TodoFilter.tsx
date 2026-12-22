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
    <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
      <button
        onClick={() => onFilterChange('all')}
        style={{
          padding: '0.5rem 1rem',
          background: filter === 'all' ? '#0066cc' : 'transparent',
          color: filter === 'all' ? 'white' : '#0066cc',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontWeight: filter === 'all' ? 'bold' : 'normal',
        }}
        aria-label="Ver todas las tareas"
        aria-pressed={filter === 'all'}
      >
        Todas
      </button>
      <button
        onClick={() => onFilterChange('active')}
        style={{
          padding: '0.5rem 1rem',
          background: filter === 'active' ? '#0066cc' : 'transparent',
          color: filter === 'active' ? 'white' : '#0066cc',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontWeight: filter === 'active' ? 'bold' : 'normal',
        }}
        aria-label="Ver tareas pendientes"
        aria-pressed={filter === 'active'}
      >
        Pendientes
      </button>
      <button
        onClick={() => onFilterChange('completed')}
        style={{
          padding: '0.5rem 1rem',
          background: filter === 'completed' ? '#0066cc' : 'transparent',
          color: filter === 'completed' ? 'white' : '#0066cc',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontWeight: filter === 'completed' ? 'bold' : 'normal',
        }}
        aria-label="Ver tareas completadas"
        aria-pressed={filter === 'completed'}
      >
        Completadas
      </button>
      <select
        aria-label="Filtrar por categoría"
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
        value={searchQuery}
        onChange={(e) => onSearchQueryChange(e.target.value)}
        style={{
          padding: '0.5rem 1rem',
          border: '1px solid #0066cc',
          borderRadius: '4px',
          minWidth: '180px',
        }}
      />
      <select
        aria-label="Ordenar tareas"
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
