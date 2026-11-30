import { clockMinutes, normaliseClockTime, type TimeSlot } from '../shared/lib/clock-times'

export type ShopHoursGroup = { days: number[]; slots: TimeSlot[] }

export const shopWeekdays = [
  { short: 'Lun', name: 'Lundi' },
  { short: 'Mar', name: 'Mardi' },
  { short: 'Mer', name: 'Mercredi' },
  { short: 'Jeu', name: 'Jeudi' },
  { short: 'Ven', name: 'Vendredi' },
  { short: 'Sam', name: 'Samedi' },
  { short: 'Dim', name: 'Dimanche' },
]

const dayLength = 24 * 60
const weekLength = shopWeekdays.length * dayLength
const dash = /\s*[–—-]\s*/

function weekdayIndex(value: string) {
  const word = value.trim().replace(/\.$/, '').toLowerCase()
  return shopWeekdays.findIndex(day => day.short.toLowerCase() === word || day.name.toLowerCase() === word)
}

function slotInterval({ from, to }: TimeSlot) {
  const start = clockMinutes(from)
  const finish = clockMinutes(to)
  if (start === undefined || start >= dayLength || finish === undefined || start === finish) return undefined
  return { start, end: finish < start ? finish + dayLength : finish }
}

export function openingMinutes(slots: TimeSlot[]) {
  return slots.reduce((total, slot) => {
    const interval = slotInterval(slot)
    return total + (interval ? interval.end - interval.start : 0)
  }, 0)
}

export function readShopHours(value: string): ShopHoursGroup[] | null {
  if (!value.trim()) return []
  const groups: ShopHoursGroup[] = []
  for (const group of value.split(';')) {
    const parts = group.split(',')
    if (parts.length !== 2) return null
    const days: number[] = []
    for (const range of parts[0].split('/')) {
      const [first, last = first, ...extra] = range.split(dash).map(weekdayIndex)
      if (first < 0 || last < first || extra.length) return null
      for (let day = first; day <= last; day++) days.push(day)
    }
    const slots: TimeSlot[] = []
    for (const range of parts[1].split('/')) {
      const [from, to, ...extra] = range.split(dash).map(normaliseClockTime)
      if (!from || !to || extra.length || !slotInterval({ from, to })) return null
      slots.push({ from, to })
    }
    groups.push({ days, slots })
  }
  return shopHoursError(groups) ? null : groups
}

export function shopHoursError(groups: ShopHoursGroup[]) {
  const assignedDays = new Set<number>()
  const intervals: { start: number; end: number }[] = []
  for (const group of groups) {
    if (group.days.length === 0) return 'Sélectionnez au moins un jour pour chaque groupe d’horaires.'
    if (group.slots.length === 0) return 'Ajoutez au moins un créneau pour les jours sélectionnés.'
    for (const day of group.days) {
      if (assignedDays.has(day)) return 'Regroupez les créneaux d’un même jour dans un seul groupe.'
      assignedDays.add(day)
      for (const slot of group.slots) {
        const interval = slotInterval(slot)
        if (!interval) return 'Renseignez deux heures valides et différentes pour chaque créneau.'
        const start = day * dayLength + interval.start
        const end = day * dayLength + interval.end
        intervals.push({ start, end: Math.min(end, weekLength) })
        if (end > weekLength) intervals.push({ start: 0, end: end - weekLength })
      }
    }
  }
  intervals.sort((left, right) => left.start - right.start)
  if (intervals.some((interval, index) => index > 0 && intervals[index - 1].end > interval.start)) {
    return 'Les créneaux d’ouverture ne doivent pas se chevaucher.'
  }
}

function formatDays(days: number[]) {
  const ranges: { first: number; last: number }[] = []
  for (const day of [...days].sort((a, b) => a - b)) {
    const range = ranges[ranges.length - 1]
    if (range && range.last + 1 === day) range.last = day
    else ranges.push({ first: day, last: day })
  }
  return ranges.map(({ first, last }) => first === last ? shopWeekdays[first].short
    : shopWeekdays[first].short + ' – ' + shopWeekdays[last].short).join(' / ')
}

export function formatShopHours(groups: ShopHoursGroup[]) {
  return groups.map(({ days, slots }) => formatDays(days) + ', '
    + slots.map(({ from, to }) => normaliseClockTime(from) + ' – ' + normaliseClockTime(to)).join(' / ')).join('; ')
}
