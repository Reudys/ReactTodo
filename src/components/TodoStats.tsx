import type { Stats } from '../hooks/useStats'

interface TodoStatsProps {
  stats: Stats
}

type StatItem = {
  label: string
  value: number | string
}

export const TodoStats: React.FC<TodoStatsProps> = ({ stats }) => {
  const items: StatItem[] = [
    { label: 'Total de tareas', value: stats.total },
    { label: 'Completadas', value: stats.completed },
    { label: 'Pendientes', value: stats.pending },
    { label: 'Porcentaje de finalización', value: stats.completionPercentage },
    { label: 'Alta', value: stats.byPriority.high },
    { label: 'Media', value: stats.byPriority.medium },
    { label: 'Baja', value: stats.byPriority.low },
    { label: 'Sin prioridad', value: stats.byPriority.none },
    { label: 'Trabajo', value: stats.byCategory.trabajo },
    { label: 'Personal', value: stats.byCategory.personal },
    { label: 'Estudios', value: stats.byCategory.estudios },
    { label: 'Hogar', value: stats.byCategory.hogar },
    { label: 'Sin categoría', value: stats.byCategory.none },
    { label: 'Vencidas', value: stats.overdue },
    { label: 'Vencen hoy', value: stats.dueToday },
    { label: 'Próximas a vencer', value: stats.upcoming },
    { label: 'Tareas actuales', value: stats.totalCreated },
    { label: 'Promedio por día activo', value: stats.averageCreatedPerActiveDay },
  ]
  for (const dc of stats.dailyCounts) {
    items.push({ label: dc.day, value: dc.count })
  }

  return (
    <div className="stats-summary" role="list">
      {items.map((item) => (
        <div className="stat-card" key={item.label} role="listitem">
          <span className="number">{item.value}</span>
          <span className="label">{item.label}</span>
        </div>
      ))}
    </div>
  )
}
