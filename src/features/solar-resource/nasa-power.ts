import type { SeasonalSolar } from '../../domain/sizing-technical'
import { nasaCityClimatology } from './nasa-city-climatology'

const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] as const
const parameter = 'ALLSKY_SFC_SW_DWN'
const endpoint = 'https://power.larc.nasa.gov/api/temporal/climatology/point'
const monthName = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' })

const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {}
const cityRecord = (city: string) => Object.prototype.hasOwnProperty.call(nasaCityClimatology, city) ? nasaCityClimatology[city] : undefined

function lowestSolarMonth(values: unknown[], city: string, range: string): SeasonalSolar | undefined {
  if (values.length !== 12 || !values.every((value): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 12)) return
  const hours = Math.min(...values)
  const index = values.indexOf(hours)
  const month = monthName.format(new Date(Date.UTC(2024, index, 1)))
  return { hours, source: `${month} · NASA POWER · ${city}${range ? ' (' + range + ')' : ''}`, provider: 'nasa-power', city }
}

export function parsePowerClimatology(payload: unknown, city: string) {
  const body = object(payload)
  const unit = object(object(body.parameters)[parameter]).units
  if (unit !== 'kW-hr/m^2/day' && unit !== 'kWh/m^2/day') return
  const monthly = object(object(object(body.properties).parameter)[parameter])
  const years = String(object(body.header).range ?? '').match(/\b(?:19|20)\d{2}\b/g)
  const range = years?.length === 2 ? years.join('–') : ''
  return lowestSolarMonth(months.map(month => monthly[month]), city, range)
}

export function cachedCitySolar(city: string) {
  const record = cityRecord(city)
  return record && lowestSolarMonth(record.monthly, city, record.years)
}

const requests = new Map<string, Promise<SeasonalSolar | undefined>>()
export function lookupCitySolar(city: string) {
  const coordinates = cityRecord(city)?.coordinates
  if (!coordinates) return Promise.resolve(undefined)
  const existing = requests.get(city)
  if (existing) return existing
  const url = new URL(endpoint)
  url.search = new URLSearchParams({ parameters: parameter, community: 'RE', format: 'JSON', latitude: String(coordinates[0]), longitude: String(coordinates[1]) }).toString()
  const request = fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) })
    .then(async response => response.ok ? parsePowerClimatology(await response.json(), city) : undefined)
    .catch(() => undefined)
  const pending = request.then(result => {
    if (!result) requests.delete(city)
    return result
  })
  requests.set(city, pending)
  return pending
}
