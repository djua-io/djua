import {useDisplayPreferences} from '../../settings/preferences'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CloudSun, Droplets, MapPin, Pencil, Sun, Thermometer, Zap } from 'lucide-react'
import { sizing, type Appliance } from '../../../domain/sizing'
import { sizingDraftStorage } from '../../../features/access/workspace'
import { Button, DetailCard } from '../../../shared/ui'
import { loadSizingWeather, type SizingWeather } from './sizing-weather-api'

const number = (value: number, digits = 1) => value.toLocaleString('fr-FR', { maximumFractionDigits: digits })
export function SizingCustomerRecap({ commune, neighborhood, city, backRoute, buildingFlow }: { commune: string; neighborhood: string; city: string; backRoute: string; buildingFlow: boolean }) {
  const [items] = useState(() => sizingDraftStorage.get<Appliance[]>('djua-items', []))
  const display=useDisplayPreferences()
  const totals = sizing(items)
  const count = items.reduce((total, item) => total + item.quantity, 0)
  const [weather, setWeather] = useState<{ commune: string; data: SizingWeather }>()
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    setWeather(undefined); setError('')
    if (!commune || city !== 'Kinshasa') return
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    loadSizingWeather(commune, controller.signal).then(data => { if (active) setWeather({ commune, data }) })
      .catch(() => { if (active) setError('Les prévisions météo sont indisponibles pour le moment. Vous pouvez continuer votre devis.') })
      .finally(() => clearTimeout(timeout))
    return () => { active = false; clearTimeout(timeout); controller.abort() }
  }, [commune, city, retry])
  const forecast = weather?.commune === commune ? weather.data : undefined
  return <>
    <DetailCard title="Consommation à couvrir" meta={<Zap size={19} />}>
      {items.length ? <>
        <div className="sizingRecapTotal"><small>Consommation quotidienne estimée</small><strong>{display.energy(totals.daily)} <span>/ jour</span></strong></div>
        <dl className="detailFacts sizingRecapFacts"><dt>Pic de puissance</dt><dd>{display.power(totals.peak)}</dd><dt>{buildingFlow ? 'Équipements et profils' : 'Appareils recensés'}</dt><dd>{number(count, 0)}</dd></dl>
        <p className="detailCardNote">{buildingFlow ? 'Logements et équipements communs de l’étape précédente.' : 'Calculé à partir des appareils et horaires de l’étape précédente.'}</p>
      </> : <p className="detailCardNote">Aucun appareil renseigné. Revenez aux besoins pour estimer la consommation.</p>}
      <Link className="button secondary" to={backRoute}><Pencil size={15} />Modifier les besoins</Link>
    </DetailCard>
    {city === 'Kinshasa' && <DetailCard title="Météo du secteur" meta={<CloudSun size={20} />}>
      {!commune ? <p className="detailCardNote">Sélectionnez une commune pour afficher les prévisions météo du secteur.</p> : <>
        <div className="sizingWeatherLocation"><MapPin size={17} /><span><b>{commune}</b>{neighborhood.trim() && <small>{neighborhood.trim()}</small>}</span></div>
        {!forecast && !error && <p className="detailCardNote" role="status">Chargement des prévisions…</p>}
        {error && <><p className="detailCardNote" role="status">{error}</p><Button secondary type="button" onClick={() => setRetry(value => value + 1)}>Réessayer</Button></>}
        {forecast && <>
          <p className="sizingWeatherDate">{new Date(forecast.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <dl className="detailFacts sizingWeatherFacts">
            <dt><Thermometer size={17} />Températures</dt><dd>{forecast.temperatureMin === null ? '—' : number(forecast.temperatureMin)} à {forecast.temperatureMax === null ? '—' : number(forecast.temperatureMax)} °C</dd>
            <dt><Droplets size={17} />Risque de pluie</dt><dd>{forecast.rainProbability === null ? 'Non disponible' : number(forecast.rainProbability, 0) + ' %'}</dd>
            <dt><Sun size={17} />Ensoleillement prévu</dt><dd>{forecast.sunshineHours === null ? 'Non disponible' : number(forecast.sunshineHours) + ' h / jour'}</dd>
          </dl>
          <p className="detailCardNote">{forecast.cityFallback ? 'Commune non localisée : prévisions de Kinshasa.' : 'Prévisions autour de ' + forecast.place + '.'} Le quartier n’est pas géolocalisé. Ces prévisions ne modifient pas le calcul solaire.</p>
          <p className="sizingWeatherSource"><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a><br />Actualisé à {new Date(forecast.fetchedAt).toLocaleTimeString('fr-FR', { timeZone: 'Africa/Kinshasa', hour: '2-digit', minute: '2-digit' })} · Kinshasa</p>
        </>}
      </>}
    </DetailCard>}
  </>
}
