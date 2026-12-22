export type PowerPoint = {
  time: number
  solar: number | null
  load: number | null
  energy: number | null
  samples?: number
}
export const bucketMs = 300000
const day = 86400000
const offset = 3600000 // Kinshasa (UTC+1)

export function powerPeriod(archive: PowerPoint[], live: PowerPoint[], now: number, days: number, back: number) {
  const tomorrow = (Math.floor((now + offset) / day) + 1) * day - offset
  const end = tomorrow - back * days * day
  const start = end - days * day
  const archived = new Set(archive.map(p => p.time))
  const points = [...archive, ...live.filter(p => !archived.has(Math.floor(p.time / bucketMs) * bucketMs))]
    .sort((a, b) => a.time - b.time)
  const selected = points.filter(p => p.time >= start && p.time < end)
  const step = days === 1 ? bucketMs : days <= 7 ? 1800000 : days <= 30 ? 7200000 : 21600000
  const groups = new Map<number, PowerPoint[]>()
  for (const point of selected) {
    const key = start + Math.floor((point.time - start) / step) * step
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(point)
  }
  function average(rows: PowerPoint[], key: 'solar' | 'load') {
    let total = 0, weight = 0
    for (const row of rows) {
      const value = row[key]
      if (value === null) continue
      const count = (key === 'load' ? row.samples : undefined) ?? 1
      total += value * count
      weight += count
    }
    return weight ? Math.max(0, total / weight) : null
  }
  const chart = Array.from(groups, ([time, rows]) => ({
    time, solar: average(rows, 'solar'), load: average(rows, 'load'),
  }))
  const energy = selected.flatMap(p => p.energy === null ? [] : [p.energy])
  return { start, end, step, chart, older: points.some(p => p.time < start),
    energy: energy.length ? Math.max(0, energy.reduce((a, b) => a + b, 0)) : null, load: average(selected, 'load') }
}
