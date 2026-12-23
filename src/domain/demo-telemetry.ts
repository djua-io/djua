import type { InstallationSummary } from './installations'

export const demoBoxId = 'DJUA-KIN-000001'

export type PositionFix = { time: number; coordinates: [number, number] }

export function validFix(value: unknown, now: number): PositionFix | undefined {
  const fix = value as PositionFix | undefined
  if (!fix || !Number.isSafeInteger(fix.time) || fix.time <= 0 || fix.time > now + 5000 ||
      !Array.isArray(fix.coordinates) || fix.coordinates.length !== 2) return
  const [lat, lon] = fix.coordinates
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 ||
      (lat === 0 && lon === 0)) return
  return { time: fix.time, coordinates: [lat, lon] }
}

export function deviceFix(value: unknown, time: number, now: number) {
  const data = value as { kit_id?: string; position_usable?: boolean; location?: Component; latitude?: number; longitude?: number }
  if (data?.kit_id !== demoBoxId || (data.position_usable !== undefined
    ? data.position_usable !== true : data.location?.valid !== true || data.location.status === 'unavailable')) return
  return validFix({ time, coordinates: [data.latitude, data.longitude] }, now)
}

export function newestFix(previous: PositionFix | undefined, candidate: unknown, now: number) {
  const next = validFix(candidate, now)
  return next && (!previous || next.time > previous.time) ? next : previous
}

type Component = { status?: string; valid?: boolean }
function availability(component?: Component) {
  if (component?.status === 'available' || component?.status === 'unavailable') return component.status
  if (component?.status || typeof component?.valid !== 'boolean') return 'unknown'
  return component.valid ? 'available' : 'unavailable'
}

function power(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : null
}

type Reading = {
  device_id: string
  received_at: string
  data: {
    kit_id: string
    interval_seconds: number
    solar?: Component & { valid: boolean; power_w: number; voltage_v: number; current_a: number; energy_interval_wh: number; energy_complete: boolean }
    battery?: Component & { valid: boolean; voltage_v: number; current_a: number }
    inverter?: Component & { basis?: string }
    gsm?: Component
    consumption?: { complete: boolean; total_power_w: number }
    location?: Component & { valid: boolean; accuracy_m?: number }
    ac_load?: Component & { valid: boolean; voltage_v: number; current_a: number; active_power_w: number }
    latitude?: number
    longitude?: number
  }
}

export function measure(value: unknown, unit: string) {
  if (typeof value === 'number' && value !== 0 && Math.abs(value) < 0.001) {
    return (value * 1e6).toLocaleString('fr-FR', { maximumSignificantDigits: 3 }) + ' µ' + unit
  }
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
  const fix = deviceFix(data, received, now)
  const gps = !!fix
  const components = {
    solar: availability(data?.solar), battery: availability(data?.battery),
    inverter: availability(data?.inverter), ac: availability(data?.ac_load),
    gps: availability(data?.location), gsm: availability(data?.gsm),
  }
  const solar = power(data?.solar?.valid && data.solar.power_w)
  const load = power(data?.consumption?.total_power_w)
  const production = measure(solar, 'W')
  const consumption = measure(load, 'W')
  const battery = measure(data?.battery?.valid && data.battery.voltage_v, 'V')
  const partial = consumption !== '—' && data?.consumption?.complete !== true
  const check = [components.solar, components.battery, components.inverter, components.ac].includes('unavailable') || production === '—' || consumption === '—' || partial || battery === '—'
  const summary: InstallationSummary = {
    id: demoBoxId, client: 'Installation démo', site: 'Démo', address: 'Kinshasa', location: 'Kinshasa',
    production, consumption: consumption + (partial ? ' (partielle)' : ''),
    boxPosition: fix ? fix.coordinates.join(', ') : 'Position indisponible',
    positionNeedsCheck: !gps, integrityNeedsCheck: check,
    boxIntegrity: check ? 'À vérifier' : 'Mesures disponibles',
    global: !online ? 'Hors ligne' : check || !gps ? 'À vérifier' : 'En bon état',
    status: !online ? 'critical' : check || !gps ? 'watch' : 'normal',
    last: online ? last : 'Hors ligne · ' + last, lastDataAgeMinutes: minutes,
  }
  const point = online ? {
    time: received,
    solar,
    load,
    energy: data?.solar?.valid && data.solar.energy_complete && Number.isFinite(data.solar.energy_interval_wh)
      ? data.solar.energy_interval_wh : null,
  } : undefined
  return { summary, components, inverterMeasured: data?.inverter?.basis === 'measured', online, battery, last, point, partial, gps, known,
    voltage: measure(data?.solar?.valid && data.solar.voltage_v, 'V'),
    current: measure(data?.solar?.valid && data.solar.current_a, 'A'),
    coordinates: fix?.coordinates,
    accuracy: measure(gps && data?.location?.accuracy_m, 'm'),
    acPower: measure(power(data?.ac_load?.valid && data.ac_load.active_power_w), 'W'),
    acVoltage: measure(data?.ac_load?.valid && data.ac_load.voltage_v, 'V'),
    acCurrent: measure(data?.ac_load?.valid && data.ac_load.current_a, 'A'),
    batteryCurrent: measure(data?.battery?.valid && data.battery.current_a, 'A'),
  }
}

export function readFence(value: unknown, time: number) {
  const data = value as { kit_id: string; state: string; position_usable: boolean; distance_m: number
    zone?: {center_latitude: number; center_longitude: number; enter_radius_m: number; exit_radius_m: number} }
  const zone = data?.zone
  if (!zone || data.kit_id !== demoBoxId || !Number.isFinite(time) ||
      ![zone.center_latitude, zone.center_longitude, zone.enter_radius_m, zone.exit_radius_m].every(Number.isFinite) ||
      Math.abs(zone.center_latitude) > 90 || Math.abs(zone.center_longitude) > 180 ||
      zone.enter_radius_m <= 0 || zone.exit_radius_m < zone.enter_radius_m) return
  return { time, fix: deviceFix(data, time, time), center: [zone.center_latitude, zone.center_longitude] as [number, number],
    radius: zone.exit_radius_m, enter: zone.enter_radius_m,
    distance: data.position_usable ? measure(data.distance_m, 'm') : '—',
    state: data.position_usable ? data.state : 'UNKNOWN' }
}
