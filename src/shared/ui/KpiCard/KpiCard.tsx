import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, type LucideIcon } from 'lucide-react'
import './kpi-card.css'

export type KpiTone = 'orange' | 'green' | 'amber' | 'red' | 'blue' | 'neutral' | 'purple'

type KpiCardProps = {
  icon: LucideIcon
  label: string
  value: ReactNode
  description: string
  tone?: KpiTone
  trend?: { value: string; direction: 'up' | 'down'; tone: 'positive' | 'negative' }
}

export function KpiCard({ icon: Icon, label, value, description, tone = 'neutral', trend }: KpiCardProps) {
  const TrendIcon = trend?.direction === 'down' ? ArrowDown : ArrowUp
  return <article className="kpiCard">
    <span className={`kpiCardIcon kpiCardIcon--${tone}`}><Icon size={26} aria-hidden="true" /></span>
    <p className="kpiCardLabel">{label}</p>
    {trend && <span className={`kpiCardTrend kpiCardTrend--${trend.tone}`} aria-label={`${trend.direction === 'up' ? 'Hausse' : 'Baisse'} de ${trend.value.replace(/[+−-]/g, '').trim()} par rapport à la période précédente`}>
      <TrendIcon size={14} aria-hidden="true" />{trend.value}
    </span>}
    <div className="kpiCardContent">
      <strong className="kpiCardValue">{value}</strong>
      <p className="kpiCardDescription">{description}</p>
    </div>
  </article>
}

export function KpiGrid({ children, label, columns = 4 }: { children: ReactNode; label: string; columns?: 3 | 4 | 5 }) {
  return <section className="kpiSection" aria-label={label}>
    <div className={`kpiGrid kpiGrid--${columns}`}>{children}</div>
  </section>
}
