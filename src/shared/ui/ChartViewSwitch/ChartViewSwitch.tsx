import { ChartColumn, ChartNoAxesColumnIncreasing, ChartPie } from 'lucide-react'
import './chart-view-switch.css'

export type ChartView = 'bar' | 'pie'

export function ChartViewSwitch({ value, onChange, label, barLabel = 'Colonnes' }: { value: ChartView; onChange: (view: ChartView) => void; label: string; barLabel?: 'Barres' | 'Colonnes' }) {
  const BarIcon = barLabel === 'Colonnes' ? ChartColumn : ChartNoAxesColumnIncreasing
  return <div className="chartViewSwitch" role="group" aria-label={`Affichage : ${label}`}>
    <button type="button" aria-pressed={value === 'bar'} onClick={() => onChange('bar')}><BarIcon size={14} aria-hidden="true" />{barLabel}</button>
    <button type="button" aria-pressed={value === 'pie'} onClick={() => onChange('pie')}><ChartPie size={14} aria-hidden="true" />Circulaire</button>
  </div>
}
