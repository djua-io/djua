import { shopCities, shopCommunes } from '../../domain/shop-location'
import { Select } from '../../shared/ui'

type ShopLocation = { city: string; commune: string }

export function ShopLocationFields({ value, existing, onChange }: {
  value: ShopLocation
  existing?: ShopLocation
  onChange: (location: ShopLocation) => void
}) {
  const cities = existing?.city && !shopCities.includes(existing.city) ? [...shopCities, existing.city] : shopCities
  const communes = shopCommunes(value.city)
  const previousCommune = existing?.city === value.city ? existing?.commune : undefined
  const options = previousCommune && !communes.includes(previousCommune) ? [...communes, previousCommune] : communes

  return <>
    <label className="accessField">Ville
      <Select aria-label="Ville" required value={value.city} onChange={event => onChange({ city: event.target.value, commune: '' })}>
        <option value="">Sélectionner une ville</option>
        {cities.map(city => <option key={city}>{city}</option>)}
      </Select>
    </label>
    <label className="accessField">Commune
      <Select aria-label="Commune" required disabled={!value.city} value={value.commune} onChange={event => onChange({ ...value, commune: event.target.value })}>
        <option value="">{value.city ? 'Sélectionner une commune' : 'Choisissez d’abord la ville'}</option>
        {options.map(commune => <option key={commune}>{commune}</option>)}
      </Select>
    </label>
  </>
}
