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

export function ClockTimeField({ label, value, onChange, placeholder = '08:00', normaliseTime = normaliseClockTime }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string
  normaliseTime?: (value: string) => string
}) {
  const period = timePeriod(value)
  return <span className="timeSlotInput">
    <input className="timeTextField" aria-label={label} inputMode="numeric" placeholder={placeholder}
      value={value} onChange={event => onChange(event.target.value)}
      onBlur={event => {
        const normalized = normaliseTime(event.currentTarget.value)
        if (normalized !== value) onChange(normalized)
      }} />
    {period && <span className="timePeriodTag" aria-hidden="true">{period}</span>}
  </span>
}

export function TimeSlotEditor<Slot extends TimeSlot>({ slots, onChange, newSlot, total, minimum = 1, labels, normaliseTime, updateSlot }: {
  slots: Slot[]
  onChange: (slots: Slot[]) => void
  newSlot?: Slot
  total?: ReactNode
  minimum?: number
  labels?: TimeSlot
  normaliseTime?: (value: string) => string
  updateSlot?: (slot: Slot, field: keyof TimeSlot, value: string) => Slot
}) {
  const update = (index: number, key: keyof TimeSlot, value: string) => {
    onChange(slots.map((slot, current) => {
      if (current !== index) return slot
      return updateSlot ? updateSlot(slot, key, value) : { ...slot, [key]: value }
    }))
  }
  const canRemove = slots.length > minimum
  return <div className="timeSlotEditor">
    {slots.map((slot, index) => <div className={'timeSlotRow' + (canRemove ? ' timeSlotRow--removable' : '')} key={index}>
      <ClockTimeField label={labels?.from ?? 'Début du créneau ' + (index + 1)} value={slot.from} normaliseTime={normaliseTime} onChange={value => update(index, 'from', value)} />
      <span className="timeSlotConnector">à</span>
      <ClockTimeField label={labels?.to ?? 'Fin du créneau ' + (index + 1)} value={slot.to} normaliseTime={normaliseTime} placeholder="13:00" onChange={value => update(index, 'to', value)} />
      {canRemove && <button type="button" className="timeSlotRemove" aria-label={'Supprimer le créneau ' + (index + 1)}
        onClick={() => onChange(slots.filter((_, current) => current !== index))}><Trash2 size={16} aria-hidden="true" /></button>}
    </div>)}
    {(newSlot || total != null) && <div className="timeSlotSummary">
      {newSlot && <button type="button" className="timeSlotAdd" onClick={() => onChange([...slots, { ...newSlot }])}><Plus size={15} aria-hidden="true" />Ajouter un créneau</button>}
      {total != null && <span>{total}</span>}
    </div>}
  </div>
}

export const frenchWeekdays = [
  { value: 1, short: 'Lun', name: 'Lundi' }, { value: 2, short: 'Mar', name: 'Mardi' },
  { value: 3, short: 'Mer', name: 'Mercredi' }, { value: 4, short: 'Jeu', name: 'Jeudi' },
  { value: 5, short: 'Ven', name: 'Vendredi' }, { value: 6, short: 'Sam', name: 'Samedi' },
  { value: 0, short: 'Dim', name: 'Dimanche' },
]

export function WeekdayPicker({ label, days = frenchWeekdays, selected, onChange, disabledDays = [], single = false }: {
  label: string; days?: typeof frenchWeekdays; selected: number[]; onChange: (days: number[]) => void
  disabledDays?: number[]; single?: boolean
}) {
  return <div className="weekdayPicker choicePills" role="group" aria-label={label}>
    {days.map(day => {
      const active = selected.includes(day.value)
      return <button key={day.value} type="button" aria-label={day.name} aria-pressed={active} disabled={!active && disabledDays.includes(day.value)}
        onClick={() => onChange(single ? [day.value] : active ? selected.filter(value => value !== day.value) : [...selected, day.value].sort((a, b) => a - b))}>{day.short}</button>
    })}
  </div>
}
