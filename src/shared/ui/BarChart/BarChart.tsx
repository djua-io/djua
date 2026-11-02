import type { DonutChartItem } from '../DonutChart/DonutChart'
import './bar-chart.css'

export function BarChart({ items, label, totalLabel, locale = 'fr-FR', showPercentages = true }: { items: DonutChartItem[]; label: string; totalLabel: string; locale?: string; showPercentages?: boolean }) {
  const values = items.filter(item => Number.isFinite(item.value) && item.value > 0)
  const total = values.reduce((sum, item) => sum + item.value, 0)
  const maximum = Math.max(1, ...values.map(item => item.value))
  const format = (value: number, digits = 0) => value.toLocaleString(locale, { maximumFractionDigits: digits })
  return <div className="categoryBarChart" role="group" aria-label={label}>
    <p className="categoryBarTotal">{format(total)} {totalLabel}</p>
    {values.length > 0 && <div className="categoryColumnsScroll" role="region" aria-label={`Colonnes : ${label}`} tabIndex={0}>
      <ul className="categoryColumnGrid" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(48px, 1fr))`, minWidth: values.length * 48 + Math.max(0, values.length - 1) * 5 }}>{values.map(item => <li key={item.label}>
        <div className="categoryColumnTrack"><span style={{ height: `${item.value / maximum * 100}%`, background: item.color }}><b>{showPercentages ? `${format(item.value / total * 100, 1)} %` : item.displayValue || format(item.value)}</b></span></div>
        <span className="categoryColumnName" title={item.label}>{item.label}</span>
        {showPercentages && <small className="categoryColumnValue">{item.displayValue || format(item.value)}</small>}
      </li>)}</ul>
    </div>}
    {!values.length && <p className="categoryBarEmpty">Aucune donnée à afficher.</p>}
  </div>
}
