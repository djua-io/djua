export function scheduleDateOffset(today: string, days: number) {
  const date = new Date(today + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
