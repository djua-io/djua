import { useState } from 'react'
import { Building2, Globe2, LockKeyhole, Store } from 'lucide-react'
import { emptyReportTerritory, reportTerritorySummary, type ReportPrincipal, type ReportShop, type ReportTerritoryFilters } from '../../domain/report-access'
import type { ReportRow } from '../../domain/reports'
import { Card, DataTable, Input, Select, TableEmptyState } from '../../shared/ui'
import { technicianName } from '../operations'

export function ReportScope({ principal, organization, shops, value, onChange }: { principal: ReportPrincipal; organization: string; shops: ReportShop[]; value: ReportTerritoryFilters; onChange: (value: ReportTerritoryFilters) => void }) {
  const network = principal.role === 'admin'
  const titles = { admin: 'Réseau de l’organisation', 'shop-admin': shops.length > 1 ? 'Mes shops · Équipe et activité' : 'Mon shop · Équipe et activité', sales: 'Mon portefeuille commercial', technician: 'Mes affectations terrain' }
  const descriptions = { admin: 'Croisez les provinces, les villes et un ou plusieurs shops.', 'shop-admin': 'Activités et résultats des shops qui vous sont rattachés.', sales: 'Vos devis, vos dossiers et les installations de votre portefeuille.', technician: 'Vos dossiers et tickets affectés, ainsi que les installations liées.' }
  const provinces = [...new Set(shops.map(shop => shop.province))].sort()
  const provinceShops = shops.filter(shop => !value.province || shop.province === value.province)
  const cities = [...new Set(provinceShops.map(shop => shop.city))].sort()
  const cityShops = provinceShops.filter(shop => !value.city || shop.city === value.city)
  return <Card className="analyticsAccess"><div className="analyticsAccessTitle">{network ? <Globe2 size={20} /> : <LockKeyhole size={19} />}<div><h2>{titles[principal.role]}</h2><p>{descriptions[principal.role]}</p></div><span>{organization}</span></div>
    {network ? <div className="analyticsTerritoryFilters"><label>Province<Select aria-label="Province du rapport" value={value.province} onChange={event => onChange({ province: event.target.value, city: '', shopIds: [] })}><option value="">Toutes les provinces</option>{provinces.map(province => <option key={province}>{province}</option>)}</Select></label><label>Ville<Select aria-label="Ville du rapport" value={value.city} onChange={event => onChange({ ...value, city: event.target.value, shopIds: [] })}><option value="">Toutes les villes</option>{cities.map(city => <option key={city}>{city}</option>)}</Select></label><div className="analyticsShopControl"><span>Shops</span><details className="analyticsShopPicker"><summary><Store size={15} />{value.shopIds.length ? `${value.shopIds.length} shop(s) sélectionné(s)` : 'Tous les shops du périmètre'}</summary><fieldset><legend>Sélectionner les shops</legend><label><Input type="checkbox" checked={!value.shopIds.length} onChange={() => onChange({ ...value, shopIds: [] })} />Tous les shops du périmètre</label>{cityShops.map(shop => <label key={shop.id}><Input type="checkbox" checked={value.shopIds.includes(shop.id)} onChange={() => onChange({ ...value, shopIds: value.shopIds.includes(shop.id) ? value.shopIds.filter(id => id !== shop.id) : [...value.shopIds, shop.id] })} /><span>{shop.name}<small>{shop.city} · {shop.province}</small></span></label>)}</fieldset></details></div><p className="analyticsTerritoryNote">L’annuaire de démonstration contient {shops.length} shops. Un shop sans dossier conserve un résultat vide.</p></div> : <div className="analyticsLockedScope"><Store size={15} />
      {shops.length > 1 ? <label className="analyticsShopControl">Shop<Select aria-label="Shop du rapport" value={value.shopIds[0] || ''} onChange={event => onChange({ ...emptyReportTerritory, shopIds: event.target.value ? [event.target.value] : [] })}>
        <option value="">Tous mes shops</option>{shops.map(shop => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
      </Select></label> : <b>{shops[0]?.name || 'Aucun shop rattaché'}</b>}
      {principal.role === 'technician' && <span>Affectations de {technicianName(principal.technicianId || '')}</span>}
    </div>}
  </Card>
}

export function ReportTerritoryComparison({ rows, onReset }: { rows: ReportRow[]; onReset: () => void }) {
  const [group, setGroup] = useState<'shopName' | 'city' | 'province'>('shopName')
  const data = reportTerritorySummary(rows, group)
  return <Card className="analyticsCard analyticsTerritoryComparison"><header className="analyticsCardHeading"><div><h2>Comparer les territoires</h2><p>Les mêmes filtres s’appliquent à chaque activité.</p></div><Select aria-label="Comparer les territoires par" value={group} onChange={event => setGroup(event.target.value as typeof group)}><option value="shopName">Par shop</option><option value="city">Par ville</option><option value="province">Par province</option></Select></header><div className="analyticsTableScroll"><DataTable className="analyticsTable" aria-label="Comparaison des territoires"><thead><tr><th>{group === 'shopName' ? 'Shop' : group === 'city' ? 'Ville' : 'Province'}</th><th>Devis</th><th>Mise en service</th><th>Parc solaire</th><th>Tickets</th><th>Tickets ouverts</th></tr></thead><tbody>{data.map(item => <tr key={item.label}><td><Building2 size={14} /> {item.label}</td><td>{item.quotes}</td><td>{item.commissioning}</td><td>{item.installations}</td><td>{item.interventions}</td><td>{item.openTickets}</td></tr>)}</tbody></DataTable></div>{!data.length && <TableEmptyState title="Aucun territoire à comparer" description="Aucun dossier pour les territoires sélectionnés. Modifiez les critères du rapport." onReset={onReset} />}</Card>
}
