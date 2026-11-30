export type TimeSlot = { from: string; to: string }

export function clockMinutes(value: string): number | undefined {
  const compact = value.trim().replace(/^(\d{1,2})(\d{2})$/, '$1:$2')
  const time = compact.match(/^(\d{1,2})(?:[:h](\d{0,2}))?$/i)
  if (!time) return undefined
  const hour = Number(time[1])
  const minute = Number(time[2] || 0)
  if (minute >= 60 || hour > 24 || (hour === 24 && minute !== 0)) return undefined
  return hour * 60 + minute
}

export function normaliseClockTime(value: string) {
  const minutes = clockMinutes(value)
  if (minutes === undefined) return value
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}
