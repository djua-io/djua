import './donut-chart.css'

export type DonutChartItem = { label: string; value: number; color: string; displayValue?: string }

/** A part-to-whole chart with the same values available as a readable legend. */
export function DonutChart({ items, label, totalLabel, locale = 'fr-FR', showPercentages = true }: { items: DonutChartItem[]; label: string; totalLabel: string; locale?: string; showPercentages?: boolean }) {
  const values = items.filter(item => Number.isFinite(item.value) && item.value > 0)
  const total = values.reduce((sum, item) => sum + item.value, 0)
  const format = (value: number, digits = 0) => value.toLocaleString(locale, { maximumFractionDigits: digits })
  let offset = 0
  const segments = values.map(item => {
    const start = offset
    offset += item.value / total * 100
    return `${item.color} ${start}% ${offset}%`
  })

  return <div className="donutChart" role="group" aria-label={label}>
    <div className="donutChartLayout">
      <div className="donutChartRing" role="img" aria-label={`${format(total)} ${totalLabel}`} style={{ background: total ? `conic-gradient(${segments.join(', ')})` : '#E8EDF3' }}>
        <div className="donutChartCenter"><strong>{format(total)}</strong><span>{totalLabel}</span></div>
      </div>
      <ul className="donutChartLegend" data-percentages={showPercentages}>{values.map(item => <li key={item.label}>
        <i aria-hidden="true" style={{ background: item.color }} /><span>{item.label}</span><b>{item.displayValue || format(item.value)}</b>{showPercentages && <small>{format(item.value / total * 100, 1)} %</small>}
      </li>)}</ul>
    </div>
  </div>
}
