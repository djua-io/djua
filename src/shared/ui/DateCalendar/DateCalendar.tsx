import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { scheduleDateOffset } from '../../lib/calendar-dates'
import './date-calendar.css'

const dayLabel = (date: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'))
const monthKey = (value: string) => value.slice(0, 7) + '-01'
const shiftMonth = (value: string, offset: number) => {
  const date = new Date(value + 'T12:00:00Z')
  date.setUTCMonth(date.getUTCMonth() + offset)
  return date.toISOString().slice(0, 10)
}

/** Single-date version of the park calendar: French weekdays and orange selection. */
export function DateCalendar({ value, min, onChange, isDateDisabled }: { value: string; min: string; onChange: (date: string) => void; isDateDisabled?: (date: string) => boolean }) {
  const id = useId()
  const [month, setMonth] = useState(() => monthKey(value && value >= min ? value : min))
  const root = useRef<HTMLDivElement>(null)
  const first = new Date(month + 'T12:00:00Z')
  const padding = (first.getUTCDay() + 6) % 7
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  const dates = Array.from({ length: count }, (_, day) => scheduleDateOffset(month, day))
  const focusDate = dates.includes(value) && value >= min && !isDateDisabled?.(value) ? value : dates.find(date => date >= min && !isDateDisabled?.(date))
  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, date: string) => {
    const weekday = (new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday }
    if (!(event.key in offsets)) return
    event.preventDefault()
    const target = scheduleDateOffset(date, offsets[event.key])
    if (target < min || isDateDisabled?.(target)) return
    setMonth(monthKey(target))
    requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>('[data-date="' + target + '"]')?.focus())
  }
  return <div className="dateCalendar" ref={root}>
    <div className="dateCalendarHeading"><h3 id={id}>{new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first)}</h3><div>
      <button type="button" aria-label="Mois précédent" disabled={month <= monthKey(min)} onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={16} /></button>
      <button type="button" aria-label="Mois suivant" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={16} /></button>
    </div></div>
    <div role="group" aria-labelledby={id}>
      <div className="dateCalendarWeekdays" aria-hidden="true">{['L','M','M','J','V','S','D'].map((day, index) => <span key={index}>{day}</span>)}</div>
      <div className="dateCalendarDays">{Array.from({ length: padding }, (_, index) => <span key={'blank-' + index} />)}{dates.map(date => <button type="button" key={date} data-date={date} aria-label={dayLabel(date)} aria-pressed={value === date} aria-current={date === min ? 'date' : undefined} disabled={date < min || isDateDisabled?.(date)} tabIndex={date === focusDate ? 0 : -1} onKeyDown={event => moveFocus(event, date)} onClick={() => onChange(date)}>{Number(date.slice(-2))}</button>)}</div>
    </div>
    <div className="dateCalendarSelection" aria-live="polite"><CalendarDays size={16} /><span>{value ? dayLabel(value) : 'Sélectionnez une date'}</span></div>
  </div>
}
