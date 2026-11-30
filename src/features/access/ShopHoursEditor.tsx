import { Plus, Trash2 } from 'lucide-react'
import { openingMinutes, shopWeekdays, type ShopHoursGroup } from '../../domain/shop-hours'
import { TimeSlotEditor, WeekdayPicker } from '../../shared/ui'
import './shop-hours-editor.css'

const initialSlot = { from: '08:00', to: '18:00' }
const additionalSlot = { from: '', to: '' }
const hoursFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const daysOfWeek = shopWeekdays.map((day, value) => ({ ...day, value }))

export function ShopHoursEditor({ groups, previous, onChange }: {
  groups: ShopHoursGroup[] | null
  previous: string
  onChange: (groups: ShopHoursGroup[]) => void
}) {
  const schedule = groups ?? []
  const assignedDays = new Set(schedule.flatMap(group => group.days))

  const replace = (index: number, group: ShopHoursGroup) => {
    onChange(schedule.map((existing, position) => position === index ? group : existing))
  }
  const addGroup = () => {
    const days = schedule.length === 0 ? [0, 1, 2, 3, 4] : []
    onChange([...schedule, { days, slots: [{ ...initialSlot }] }])
  }

  return <div className="shopHoursSettings">
    {groups === null && <p className="shopHoursPrevious">Horaires enregistrés <strong>{previous}</strong></p>}
    {groups?.length === 0 && <p className="shopHoursPrevious">Aucun horaire configuré.</p>}
    {schedule.map((group, index) => <fieldset key={index} className="shopHoursGroup">
      <legend>{'Horaires ' + (index + 1)}</legend>
      <WeekdayPicker label="Jours d’ouverture" days={daysOfWeek} selected={group.days} disabledDays={[...assignedDays]}
        onChange={days => replace(index, { ...group, days })} />
      <TimeSlotEditor slots={group.slots} onChange={slots => replace(index, { ...group, slots })}
        newSlot={additionalSlot} total={<><b>{hoursFormat.format(openingMinutes(group.slots) / 60)} h</b> / jour</>} />
      <button className="shopHoursDelete" type="button" aria-label={'Supprimer les horaires ' + (index + 1)}
        onClick={() => onChange(schedule.filter((_, current) => current !== index))}><Trash2 size={16} aria-hidden="true" /></button>
    </fieldset>)}
    {assignedDays.size < shopWeekdays.length && <button className="shopHoursAdd" type="button" onClick={addGroup}>
      <Plus size={16} aria-hidden="true" />{groups === null ? 'Remplacer les horaires' : 'Ajouter des horaires'}
    </button>}
  </div>
}
