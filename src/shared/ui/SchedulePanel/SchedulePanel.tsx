import { useId, type ReactNode } from 'react'
import { CalendarDays } from 'lucide-react'
import { Button } from '../Button/Button'
import { DateCalendar } from '../DateCalendar/DateCalendar'
import './schedule-panel.css'

export { scheduleDateOffset } from '../../lib/calendar-dates'

/** Calendar selection and a contextual pane shared by appointment workflows. */
export function SchedulePanel({ title, prompt, today, date, onDateChange, children, note, onNoteChange, submitLabel = 'Planifier', onSubmit, error, context, isDateDisabled }: {
  title: string; prompt: string; today: string; date: string; onDateChange: (date: string) => void; children?: ReactNode;
  note?: string; onNoteChange?: (note: string) => void; submitLabel?: string; onSubmit: () => void; error?: string; context: ReactNode
  isDateDisabled?: (date: string) => boolean
}) {
  const id = useId()
  return <div className="schedulePanelFrame"><section className="schedulePanel" aria-labelledby={id + '-title'} onKeyDown={event => { if (event.key === 'Enter' && event.target instanceof HTMLInputElement) { event.preventDefault(); event.stopPropagation(); if (event.target.type !== 'radio') onSubmit() } }}>
    <div className="schedulePlan"><h2 id={id + '-title'}>{title}</h2><p>{prompt}</p>
      <fieldset className="scheduleDates"><legend>Date du rendez-vous</legend><DateCalendar value={date} min={today} onChange={onDateChange} isDateDisabled={isDateDisabled} /></fieldset>
      {children}
      {onNoteChange && <label className="scheduleNote">Note (facultatif)<textarea rows={3} value={note || ''} onChange={event => onNoteChange(event.target.value)} /></label>}
      {error && <p className="scheduleError" role="alert">{error}</p>}
      <Button type="button" onClick={onSubmit}><CalendarDays size={17} />{submitLabel}</Button>
    </div>
    <div className="scheduleContext">{context}</div>
  </section></div>
}
