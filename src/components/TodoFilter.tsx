import type { Filter, Category } from '../types/todo'
import { CATEGORIES } from '../types/todo'

interface TodoFilterProps {
  filter: Filter
  onFilterChange: (newFilter: Filter) => void
  categoryFilter: Category | 'all'
  onCategoryFilterChange: (filter: Category | 'all') => void
}

export const TodoFilter: React.FC<TodoFilterProps> = ({ filter, onFilterChange, categoryFilter, onCategoryFilterChange }) => {
  return (
    <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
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
    </div>
  )
}
