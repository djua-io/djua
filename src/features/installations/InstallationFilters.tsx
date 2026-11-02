import { X } from 'lucide-react'
import { defaultInstallationFilters, type InstallationListFilters } from '../../domain/installation-filters'
import { FilterPopover, Select } from '../../shared/ui'

type FilterKey = keyof InstallationListFilters
const filterLabels: Record<FilterKey, string> = {
  production: 'Production', consumption: 'Consommation', integrity: 'Intégrité', lastData: 'Dernière donnée',
}
const energyOptions = [['all', 'Tous les états'], ['normal', 'Normale'], ['low', 'Plus faible'], ['high', 'Plus élevée']]
const filterOptions: Record<FilterKey, string[][]> = {
  production: energyOptions,
  consumption: energyOptions,
  integrity: [['all', 'Tous les états'], ['confirmed', 'Confirmée'], ['check', 'À vérifier']],
  lastData: [['all', 'Toutes les données'], ['15m', '15 dernières minutes'], ['1h', 'Dernière heure'], ['24h', 'Dernières 24 heures'], ['older', 'Plus de 24 heures']],
}
const filterKeys = Object.keys(filterLabels) as FilterKey[]

type InstallationFiltersProps = { filters: InstallationListFilters; onChange: (filters: InstallationListFilters) => void }

export function InstallationFilters({ filters, onChange }: InstallationFiltersProps) {
  return <FilterPopover title="Filtrer les installations" value={filters} defaults={defaultInstallationFilters} onApply={onChange} activeCount={filterKeys.filter(key => filters[key] !== 'all').length}>
    {(draft, setDraft) => filterKeys.map(key => <label key={key}>{filterLabels[key]}<Select value={draft[key]} onChange={event => setDraft(current => ({ ...current, [key]: event.target.value }))}>{filterOptions[key].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></label>)}
  </FilterPopover>
}

export function ActiveInstallationFilters({ filters, onChange }: InstallationFiltersProps) {
  const activeKeys = filterKeys.filter(key => filters[key] !== 'all')
  if (!activeKeys.length) return null
  return <div className="installationActiveFilters" role="region" aria-label="Filtres actifs">
    {activeKeys.map(key => <button key={key} type="button" aria-label={'Retirer le filtre ' + filterLabels[key]} onClick={() => onChange({ ...filters, [key]: 'all' })}>{filterLabels[key]} : {filterOptions[key].find(([value]) => value === filters[key])?.[1]}<X size={13} /></button>)}
    <button className="installationClearFilters" type="button" onClick={() => onChange(defaultInstallationFilters)}>Tout effacer</button>
  </div>
}
