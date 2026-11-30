import { useState, type ReactNode } from 'react'
import { Building2, Globe2, LockKeyhole, Store } from 'lucide-react'
import { emptyReportTerritory, filterReportShops, reportTerritorySummary, type ReportPrincipal, type ReportShop, type ReportTerritoryFilters, type ReportTerritoryGroup } from '../../domain/report-access'
import type { ReportFilters, ReportMetric, ReportRow } from '../../domain/reports'
import { shopsMatchingOperationalFilters } from '../../domain/operational-filters'
import { Card, DataTable, Input, Select, TableEmptyState } from '../../shared/ui'
import { technicianName } from '../operations'
import { OperationalShopPicker } from '../access'
import { formatReportMetric } from './report-format'

type ReportScopeProps = {
  principal: ReportPrincipal
  organization: string
  shops: ReportShop[]
  value: ReportTerritoryFilters
  onChange: (value: ReportTerritoryFilters) => void
  dates: Pick<ReportFilters, 'start' | 'end'>
  onDateChange: (key: 'start' | 'end', value: string) => void
  invalidRange: boolean
  actions: ReactNode
}

export function ReportScope({ principal, organization, shops, value, onChange, dates, onDateChange, invalidRange, actions }: ReportScopeProps) {
  const [query, setQuery] = useState('')
  const network = principal.role === 'admin'
  const titles = { admin: 'Réseau de l’organisation', 'shop-admin': shops.length > 1 ? 'Mes shops · Équipe et activité' : 'Mon shop · Équipe et activité', sales: 'Mon portefeuille commercial', technician: 'Mes affectations terrain' }
  const descriptions = { admin: 'Croisez les provinces, les villes et un ou plusieurs shops.', 'shop-admin': 'Activités et résultats des shops qui vous sont rattachés.', sales: 'Vos devis, vos abonnements aux kits, vos dossiers et les installations de votre portefeuille.', technician: 'Vos dossiers et tickets affectés, ainsi que les installations liées.' }
  const provinces = [...new Set(shops.map(shop => shop.province))].sort()
  const provinceShops = filterReportShops(shops, { ...emptyReportTerritory, province: value.province })
  const cities = [...new Set(provinceShops.map(shop => shop.city))].sort()
  const cityShops = filterReportShops(provinceShops, { ...emptyReportTerritory, city: value.city })
  const visibleShops = shopsMatchingOperationalFilters(cityShops, { province: '', city: '', shopName: query }).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const selected = cityShops.filter(shop => value.shopIds.includes(shop.id))
  const chooseShop = (shopId: string) => {
    const shopIds = !shopId ? [] : value.shopIds.includes(shopId) ? value.shopIds.filter(id => id !== shopId) : [...value.shopIds, shopId]
    onChange({ ...value, shopIds })
  }

  return <Card className="analyticsAccess">
    <div className="analyticsAccessTitle">{network ? <Globe2 size={20} /> : <LockKeyhole size={19} />}<div><h2>{titles[principal.role]}</h2><p>{descriptions[principal.role]}</p></div><span>{organization}</span></div>
    {!network && shops.length <= 1 && <div className="analyticsLockedScope"><Store size={15} />
      <b>{shops[0]?.name || 'Aucun shop rattaché'}</b>
      {principal.role === 'technician' && <span>Affectations de {technicianName(principal.technicianId || '')}</span>}
    </div>}
    <div className="operationalFilterFields analyticsFilterFields">
      {network ? <>
        <label>Province<Select aria-label="Province du rapport" value={value.province} onChange={event => onChange({ province: event.target.value, city: '', shopIds: [] })}><option value="">Toutes les provinces</option>{provinces.map(province => <option key={province}>{province}</option>)}</Select></label>
        <label>Ville<Select aria-label="Ville du rapport" value={value.city} onChange={event => onChange({ ...value, city: event.target.value, shopIds: [] })}><option value="">Toutes les villes</option>{cities.map(city => <option key={city}>{city}</option>)}</Select></label>
        <OperationalShopPicker multiple shops={visibleShops} selected={selected} query={query} onQueryChange={setQuery} onSelect={chooseShop} />
      </> : shops.length > 1 && <label>Shop<Select aria-label="Shop du rapport" value={value.shopIds[0] || ''} onChange={event => onChange({ ...emptyReportTerritory, shopIds: event.target.value ? [event.target.value] : [] })}>
        <option value="">Tous mes shops</option>{shops.map(shop => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
      </Select></label>}
      <label>Du<Input type="date" aria-label="Début de période" max={dates.end || undefined} value={dates.start} aria-invalid={invalidRange || undefined} onChange={event => onDateChange('start', event.target.value)} /></label>
      <label>Au<Input type="date" aria-label="Fin de période" min={dates.start || undefined} value={dates.end} aria-invalid={invalidRange || undefined} onChange={event => onDateChange('end', event.target.value)} /></label>
    </div>
    {invalidRange && <p className="analyticsError" role="alert">La date de fin doit être postérieure ou égale à la date de début.</p>}
    <div className="analyticsFilterActions">{actions}</div>
  </Card>
}

const groupingLabels: Record<ReportTerritoryGroup, string> = { shopName: 'Shop', city: 'Ville', province: 'Province' }

export function ReportTerritoryComparison({ rows, shops, metrics, onReset }: { rows: ReportRow[]; shops: ReportShop[]; metrics: ReportMetric[]; onReset: () => void }) {
  const [group, setGroup] = useState<ReportTerritoryGroup>('shopName')
  if (!metrics.length) return null
  const data = reportTerritorySummary(rows, shops, group)

  return <Card className="analyticsCard analyticsTerritoryComparison">
    <header className="analyticsCardHeading"><h2>Comparer les territoires</h2><Select aria-label="Comparer les territoires par" value={group} onChange={event => setGroup(event.target.value as ReportTerritoryGroup)}><option value="shopName">Par shop</option><option value="city">Par ville</option><option value="province">Par province</option></Select></header>
    {data.length ? <div className="analyticsTableScroll">
      <DataTable className="analyticsTable" aria-label="Comparaison des territoires">
        <thead><tr><th scope="col">{groupingLabels[group]}</th>{metrics.map(metric => <th key={metric.id} scope="col">{metric.label}</th>)}</tr></thead>
        <tbody>{data.map(territory => {
          const values = new Map(territory.metrics.map(metric => [metric.id, metric]))
          return <tr key={territory.id}>
            <th scope="row"><span><Building2 size={14} aria-hidden="true" />{territory.label}</span>{territory.province && <small>{territory.province}</small>}</th>
            {metrics.map(metric => <td key={metric.id}>{formatReportMetric(values.get(metric.id) ?? { ...metric, value: null })}</td>)}
          </tr>
        })}</tbody>
      </DataTable>
    </div> : <TableEmptyState title="Aucun territoire à comparer" description="Modifiez les critères du rapport." onReset={onReset} />}
  </Card>
}
