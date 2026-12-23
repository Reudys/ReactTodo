import type { Stats } from '../hooks/useStats'

interface TodoStatsProps {
  stats: Stats
}

type StatItem = {
  label: string
  value: number | string
}

interface StatCardProps {
  item: StatItem
  barMax?: number
}

const StatCard: React.FC<StatCardProps> = ({ item, barMax }) => {
  const numericValue = typeof item.value === 'number' ? item.value : null
  let percent: number | null = null
  if (barMax !== undefined && barMax > 0 && numericValue !== null && Number.isFinite(numericValue)) {
    const rawPercent = (numericValue / barMax) * 100
    if (Number.isFinite(rawPercent)) {
      percent = Math.min(100, Math.max(0, rawPercent))
    }
  }

  return (
    <div className="stat-card" role="listitem">
      <span className="number">{item.value}</span>
      <span className="label">{item.label}</span>
      {percent !== null && (
        <div className="stat-card-bar" aria-hidden="true">
          <div className="stat-card-bar-fill" style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  )
}

export const TodoStats: React.FC<TodoStatsProps> = ({ stats }) => {
  const resumenItems: StatItem[] = [
    { label: 'Total de tareas', value: stats.total },
    { label: 'Completadas', value: stats.completed },
    { label: 'Pendientes', value: stats.pending },
    { label: 'Porcentaje de finalización', value: stats.completionPercentage },
  ]

  const actividadItems: StatItem[] = stats.dailyCounts.map((dc) => ({
    label: dc.day,
    value: dc.count,
  }))

  const prioridadItems: StatItem[] = [
    { label: 'Alta', value: stats.byPriority.high },
    { label: 'Media', value: stats.byPriority.medium },
    { label: 'Baja', value: stats.byPriority.low },
    { label: 'Sin prioridad', value: stats.byPriority.none },
  ]

  const categoriaItems: StatItem[] = [
    { label: 'Trabajo', value: stats.byCategory.trabajo },
    { label: 'Personal', value: stats.byCategory.personal },
    { label: 'Estudios', value: stats.byCategory.estudios },
    { label: 'Hogar', value: stats.byCategory.hogar },
    { label: 'Sin categoría', value: stats.byCategory.none },
  ]

  const fechaItems: StatItem[] = [
    { label: 'Vencidas', value: stats.overdue },
    { label: 'Vencen hoy', value: stats.dueToday },
    { label: 'Próximas a vencer', value: stats.upcoming },
  ]

  const productividadItems: StatItem[] = [
    { label: 'Días activos', value: stats.activeDays },
    { label: 'Promedio por día activo', value: stats.averageCreatedPerActiveDay },
  ]

  const activityMax = stats.dailyCounts.reduce((max, dc) => Math.max(max, dc.count), 0)

  const sections: Array<{ id: string; title: string; items: StatItem[]; barMax?: number }> = [
    { id: 'resumen', title: 'Resumen', items: resumenItems },
    { id: 'actividad', title: 'Actividad', items: actividadItems, barMax: activityMax },
    { id: 'prioridades', title: 'Prioridades', items: prioridadItems, barMax: stats.total },
    { id: 'categorias', title: 'Categorías', items: categoriaItems },
    { id: 'fechas-limite', title: 'Fechas límite', items: fechaItems },
    { id: 'productividad', title: 'Productividad', items: productividadItems },
  ]

  return (
    <div className="stats-dashboard">
      {sections.map((section) => (
        <section
          className="stats-section"
          key={section.id}
          aria-labelledby={section.id}
        >
          <h3 id={section.id} className="stats-section-title">{section.title}</h3>
          <div className="stats-list" role="list">
            {section.items.map((item) => (
              <StatCard key={item.label} item={item} barMax={section.barMax} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
