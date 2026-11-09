import { kinshasaCommunes } from '../../../domain/commissioning-address'

type Place = { name: string; latitude: number; longitude: number; country_code: string; admin1?: string }
export type SizingWeather = {
  place: string
  cityFallback: boolean
  date: string
  temperatureMin: number | null
  temperatureMax: number | null
  rainProbability: number | null
  sunshineHours: number | null
  fetchedAt: string
}
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '')
const object = (value: unknown): Record<string, unknown> => value !== null && typeof value === 'object' ? value as Record<string, unknown> : {}

/** Never resolve a same-named commune outside Kinshasa or use an arbitrary first result. */
export function selectWeatherPlace(payload: unknown, name: string): Place | undefined {
  const results = object(payload).results
  if (!Array.isArray(results)) return
  return results.find((item): item is Place => {
    const place = object(item)
    return typeof place.name === 'string' && normalize(place.name) === normalize(name) && place.country_code === 'CD'
      && (normalize(name) === 'kinshasa' || (typeof place.admin1 === 'string' && normalize(place.admin1) === 'kinshasa'))
      && typeof place.latitude === 'number' && Number.isFinite(place.latitude) && Math.abs(place.latitude) <= 90
      && typeof place.longitude === 'number' && Number.isFinite(place.longitude) && Math.abs(place.longitude) <= 180
  })
}

/** Missing forecasts stay missing; sunshine duration is returned by the provider in seconds. */
export function readWeatherForecast(payload: unknown) {
  const daily = object(object(payload).daily)
  const first = (key: string) => Array.isArray(daily[key]) ? daily[key][0] : undefined
  const metric = (key: string, minimum = -Infinity, maximum = Infinity) => {
    const value = first(key)
    return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum ? value : null
  }
  const date = first('time')
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Prévisions indisponibles')
  const sunshine = metric('sunshine_duration', 0, 86400)
  const forecast = {
    date,
    temperatureMin: metric('temperature_2m_min'),
    temperatureMax: metric('temperature_2m_max'),
    rainProbability: metric('precipitation_probability_max', 0, 100),
    sunshineHours: sunshine === null ? null : sunshine / 3600,
  }
  if ([forecast.temperatureMin, forecast.temperatureMax, forecast.rainProbability, forecast.sunshineHours].every(value => value === null)) throw new Error('Prévisions indisponibles')
  return forecast
}

const cache = new Map<string, { expires: number; weather: SizingWeather }>()
async function request(url: URL, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error('Service météo indisponible')
  return response.json()
}
async function geocode(name: string, signal: AbortSignal) {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({ name: name === 'Kinshasa' ? name : name + ', Kinshasa', countryCode: 'CD', count: '10', language: 'fr', format: 'json' }).toString()
  return selectWeatherPlace(await request(url, signal), name)
}

/** Commune-level weather only: no customer name, contact or quartier text is transmitted. */
export async function loadSizingWeather(commune: string, signal: AbortSignal): Promise<SizingWeather> {
  if (!kinshasaCommunes.some(value => value === commune)) throw new Error('Commune inconnue')
  const cached = cache.get(commune)
  if (cached && cached.expires > Date.now()) return cached.weather
  let place = await geocode(commune, signal)
  const cityFallback = !place && commune !== 'Kinshasa'
  if (!place) place = await geocode('Kinshasa', signal)
  if (!place) throw new Error('Localisation météo indisponible')
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({ latitude: String(place.latitude), longitude: String(place.longitude), daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunshine_duration', timezone: 'Africa/Kinshasa', forecast_days: '1' }).toString()
  const weather = { ...readWeatherForecast(await request(url, signal)), place: place.name, cityFallback, fetchedAt: new Date().toISOString() }
  cache.set(commune, { weather, expires: Date.now() + 10 * 60 * 1000 })
  return weather
}
