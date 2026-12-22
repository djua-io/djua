import type { InstallationSummary } from './installations'

export const demoBoxId = 'DJUA-KIN-000001'

type Reading = {
  device_id: string
  received_at: string
  data: {
    kit_id: string
    interval_seconds: number
    solar?: { valid: boolean; power_w: number }
    battery?: { valid: boolean; voltage_v: number }
    consumption?: { complete: boolean; total_power_w: number }
    location?: { valid: boolean }
    latitude?: number
    longitude?: number
  }
}

function measure(value: unknown, unit: string) {
  return typeof value === 'number' && Number.isFinite(value)
    ? value.toLocaleString('fr-FR', { maximumFractionDigits: 3 }) + ' ' + unit
    : '—'
}

export function demoTelemetry(payload: unknown, now: number) {
  const sample = payload as Reading | null
  const received = sample?.device_id === demoBoxId && sample.data?.kit_id === demoBoxId
    ? Date.parse(sample.received_at) : NaN
  const age = (now - received) / 1000
  const known = Number.isFinite(age) && age >= -5
  const interval = sample?.data?.interval_seconds
  const online = known && age < 3 * (typeof interval === 'number' && interval > 0 ? interval : 10)
  const data = online ? sample?.data : undefined
  const minutes = known ? Math.max(0, Math.floor(age / 60)) : 1441
  const last = !known ? 'Aucune donnée reçue' : minutes < 1 ? (age < 10 ? 'À l’instant' : 'Il y a ' + Math.floor(age) + ' s')
    : minutes < 60 ? 'Il y a ' + minutes + ' min' : minutes < 1440 ? 'Il y a ' + Math.floor(minutes / 60) + ' h' : 'Il y a au moins 24 h'
  const gps = data?.location?.valid && typeof data.latitude === 'number' && Math.abs(data.latitude) <= 90
    && typeof data.longitude === 'number' && Math.abs(data.longitude) <= 180
  const production = measure(data?.solar?.valid && data.solar.power_w, 'W')
  const consumption = measure(data?.consumption?.total_power_w, 'W')
  const battery = measure(data?.battery?.valid && data.battery.voltage_v, 'V')
  const partial = consumption !== '—' && data?.consumption?.complete !== true
  const check = production === '—' || consumption === '—' || partial || battery === '—'
  const summary: InstallationSummary = {
    id: demoBoxId, client: 'Installation démo', site: 'Démo', address: 'Kinshasa', location: 'Kinshasa',
    production, consumption: consumption + (partial ? ' (partielle)' : ''),
    boxPosition: gps ? data.latitude + ', ' + data.longitude : 'Position indisponible',
    positionNeedsCheck: !gps, integrityNeedsCheck: check,
    boxIntegrity: check ? 'À vérifier' : 'Mesures disponibles',
    global: !online ? 'Hors ligne' : check || !gps ? 'À vérifier' : 'En bon état',
    status: !online ? 'critical' : check || !gps ? 'watch' : 'normal',
    last: online ? last : 'Hors ligne · ' + last, lastDataAgeMinutes: minutes,
  }
  return { summary, online, battery, last }
}
