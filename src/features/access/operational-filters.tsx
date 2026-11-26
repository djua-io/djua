import { useId, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { defaultOperationalFilters, filterOperationalRecords, operationalLocationOptions, shopsMatchingOperationalFilters } from '../../domain/operational-filters'
import type { WorkspaceSettings } from '../../domain/settings'
import { Button, Input, Select } from '../../shared/ui'
import { OperationalShopPicker } from './OperationalShopPicker'
import { workspaceActor } from './workspace'

export function useOrganizationFilters({ directory, organization }: Pick<WorkspaceSettings, 'directory' | 'organization'>, dateHint: string, onChange?: () => void) {
  const [filters, setFilters] = useState(defaultOperationalFilters)
  const labelId = useId()
  const isOrgAdmin = workspaceActor()?.role === 'admin'
  const shops = directory.shops
  const update = (patch: Partial<typeof filters>) => {
    setFilters(current => ({ ...current, ...patch }))
    onChange?.()
  }
  const reset = () => update(defaultOperationalFilters)
  const invalidPeriod = !!filters.start && !!filters.end && filters.start > filters.end
  const apply = <T,>(records: T[], shopOf: (record: T) => string | undefined, dateOf: (record: T, timeZone: string) => string) =>
    isOrgAdmin ? filterOperationalRecords(records, shops, filters, shopOf, record => dateOf(record, organization.timezone)) : records

  if (!isOrgAdmin) return { apply, controls: null, reset }
  const provinces = operationalLocationOptions(shops, 'province')
  const cities = operationalLocationOptions(shopsMatchingOperationalFilters(shops, { ...defaultOperationalFilters, province: filters.province }), 'city')
  const matchingShops = shopsMatchingOperationalFilters(shops, filters).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const controls = <fieldset className="operationalFilters">
    <legend>Périmètre et période</legend>
    <div className="operationalFilterFields">
      <label><span id={`${labelId}-province`}>Province</span><Select aria-labelledby={`${labelId}-province`} value={filters.province} onChange={event => update({ province: event.target.value, city: '', shopId: '' })}><option value="">Toutes les provinces</option>{provinces.map(province => <option key={province}>{province}</option>)}</Select></label>
      <label><span id={`${labelId}-city`}>Ville</span><Select aria-labelledby={`${labelId}-city`} value={filters.city} onChange={event => update({ city: event.target.value, shopId: '' })}><option value="">Toutes les villes</option>{cities.map(city => <option key={city}>{city}</option>)}</Select></label>
      <OperationalShopPicker shops={matchingShops} selected={shops.filter(shop => shop.id === filters.shopId)} query={filters.shopName} onQueryChange={shopName => update({ shopName, shopId: '' })} onSelect={shopId => update({ shopId, shopName: '' })} />
      <label>Du<Input type="date" value={filters.start} max={filters.end || undefined} aria-invalid={invalidPeriod || undefined} onChange={event => update({ start: event.target.value })} /></label>
      <label>Au<Input type="date" value={filters.end} min={filters.start || undefined} aria-invalid={invalidPeriod || undefined} onChange={event => update({ end: event.target.value })} /></label>
    </div>
    <div className="operationalFilterFooter">
      <small>{dateHint}</small>
      {Object.values(filters).some(Boolean) && <Button type="button" secondary onClick={reset}><RotateCcw size={14} />Effacer ces filtres</Button>}
    </div>
    {invalidPeriod && <p className="operationalFilterError" role="alert">La date de fin doit suivre ou être égale à la date de début.</p>}
  </fieldset>
  return { apply, controls, reset }
}
