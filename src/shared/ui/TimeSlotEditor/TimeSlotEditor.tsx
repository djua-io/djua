import type { ReactNode } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { clockMinutes, normaliseClockTime, type TimeSlot } from '../../lib/clock-times'
import './time-slot-editor.css'

function timePeriod(value: string) {
  const minutes = clockMinutes(value)
  if (minutes === undefined) return ''
  const hour = (minutes / 60) % 24
  return hour < 6 || hour >= 18 ? 'Soir' : hour < 12 ? 'Matin' : hour < 14 ? 'Midi' : 'Après-midi'
}

export function TimeSlotEditor({ slots, onChange, newSlot, total, minimum = 1, normaliseTime = normaliseClockTime }: {
  slots: TimeSlot[]
  onChange: (slots: TimeSlot[]) => void
  newSlot: TimeSlot
  total: ReactNode
  minimum?: number
  normaliseTime?: (value: string) => string
}) {
  const update = (index: number, key: keyof TimeSlot, value: string) => {
    onChange(slots.map((slot, current) => current === index ? { ...slot, [key]: value } : slot))
  }
  const field = (index: number, key: keyof TimeSlot, value: string, label: string, placeholder: string) => {
    const period = timePeriod(value)
    return <div className="timeSlotInput">
      <input className="timeTextField" aria-label={label + ' du créneau ' + (index + 1)} inputMode="numeric" placeholder={placeholder}
        value={value} onChange={event => update(index, key, event.target.value)}
        onBlur={event => {
          const normalized = normaliseTime(event.currentTarget.value)
          if (normalized !== value) update(index, key, normalized)
        }} />
      {period && <span className="timePeriodTag" aria-hidden="true">{period}</span>}
    </div>
  }
  const canRemove = slots.length > minimum
  return <div className="timeSlotEditor">
    {slots.map((slot, index) => <div className={'timeSlotRow' + (canRemove ? ' timeSlotRow--removable' : '')} key={index}>
      {field(index, 'from', slot.from, 'Début', '08:00')}
      <span className="timeSlotConnector">à</span>
      {field(index, 'to', slot.to, 'Fin', '13:00')}
      {canRemove && <button type="button" className="timeSlotRemove" aria-label={'Supprimer le créneau ' + (index + 1)}
        onClick={() => onChange(slots.filter((_, current) => current !== index))}><Trash2 size={16} aria-hidden="true" /></button>}
    </div>)}
    <div className="timeSlotSummary">
      <button type="button" className="timeSlotAdd" onClick={() => onChange([...slots, { ...newSlot }])}><Plus size={15} aria-hidden="true" />Ajouter un créneau</button>
      <span>{total}</span>
    </div>
  </div>
}
