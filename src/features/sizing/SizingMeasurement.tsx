import { useId } from 'react'

export function SizingMeasurement({ label, unit, value, hint, max, onChange }: {
  label: string; unit: string; value: string; hint?: string; max?: number; onChange: (value: string) => void
}) {
  const id = useId()
  return <div className="sizingSiteField">
    <label htmlFor={id}>{label}</label>
    <div className="sizingSiteMeasure">
      <input id={id} type="number" min="0" max={max} step="any" inputMode="decimal" value={value} aria-describedby={`${id}-unit${hint ? ` ${id}-hint` : ''}`} onChange={event => onChange(event.target.value)} />
      <span id={`${id}-unit`}>{unit}</span>
    </div>
    {hint && <small id={`${id}-hint`}>{hint}</small>}
  </div>
}
