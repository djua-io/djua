import { calculateReportMetrics, type ReportModule, type ReportRow } from './reports'
import { canOpenKits } from './kits'

export type ReportRole = 'admin' | 'shop-admin' | 'sales' | 'technician'
export type ReportPrincipal = { role: ReportRole; organizationId: string; userId: string; shopIds: string[]; technicianId?: string }
export type ReportShop = { id: string; organizationId: string; name: string; city: string; province: string }
export type ReportTerritoryFilters = { province: string; city: string; shopIds: string[] }
export type ReportTerritoryGroup = 'shopName' | 'city' | 'province'
export const emptyReportTerritory: ReportTerritoryFilters = { province: '', city: '', shopIds: [] }
export function reportPermissions(principal: ReportPrincipal) {
  const modules: ReportModule[] = principal.role === 'technician' ? ['commissioning', 'installations', 'interventions'] : ['quotes', 'commissioning', 'installations', 'interventions']
  if (canOpenKits(principal.role) && principal.organizationId) modules.push('kits')
  return { network: principal.role === 'admin', team: principal.role === 'admin' || principal.role === 'shop-admin', modules }
}

/** Access is applied before user filters, aggregates, available options and exports. */
export function authorizeReportRows(rows: ReportRow[], principal: ReportPrincipal) {
  if (!principal.organizationId || !principal.userId) return []
  const tenant = rows.filter(row => row.organizationId === principal.organizationId)
  if (principal.role === 'admin') return tenant
  const ownShops = tenant.filter(row => !!row.shopId && principal.shopIds.includes(row.shopId))
  if (principal.role === 'shop-admin') return ownShops
  if (principal.role === 'technician' && !principal.technicianId) return []
  const assigned = new Set(ownShops.filter(row => principal.role === 'sales'
    ? row.salesRepresentativeId === principal.userId || row.module === 'commissioning' && row.technicianId === principal.userId
    : (row.module === 'commissioning' || row.module === 'interventions') && (row.technicianId === principal.technicianId || row.installerId === principal.technicianId || row.installerIds?.includes(principal.technicianId!))))
  const installations = new Set([...assigned].map(row => row.installationId).filter(Boolean))
  return ownShops.filter(row => assigned.has(row) || row.module === 'installations' && installations.has(row.id))
}
export function authorizedReportShops(shops: ReportShop[], principal: ReportPrincipal) {
  return shops.filter(shop => shop.organizationId === principal.organizationId && (principal.role === 'admin' || principal.shopIds.includes(shop.id)))
}
export function filterReportTerritory(rows: ReportRow[], filters: ReportTerritoryFilters) {
  return rows.filter(row => matchesTerritory(row, row.shopId, filters))
}
export function filterReportShops(shops: ReportShop[], filters: ReportTerritoryFilters) {
  return shops.filter(shop => matchesTerritory(shop, shop.id, filters))
}
function matchesTerritory(location: { province?: string; city?: string }, shopId: string | undefined, filters: ReportTerritoryFilters) {
  return (!filters.province || location.province === filters.province) && (!filters.city || location.city === filters.city) && (!filters.shopIds.length || !!shopId && filters.shopIds.includes(shopId))
}

export function reportTerritorySummary(rows: ReportRow[], shops: ReportShop[], group: ReportTerritoryGroup) {
  const groups = new Map<string, { label: string; province: string; rows: ReportRow[] }>()
  function register(location: Pick<ReportRow, 'shopId' | 'shopName' | 'city' | 'province'>) {
    const name = location[group]
    const province = group === 'city' && name ? location.province || '' : ''
    const key = !name ? '' : group === 'shopName' ? location.shopId || name : JSON.stringify([name, province])
    const existing = groups.get(key)
    if (existing) return existing
    const entry = { label: name || 'Non renseigné', province, rows: [] as ReportRow[] }
    groups.set(key, entry)
    return entry
  }
  for (const shop of shops) register({ shopId: shop.id, shopName: shop.name, city: shop.city, province: shop.province })
  for (const row of rows) register(row).rows.push(row)
  return [...groups]
    .sort(([, a], [, b]) => a.label.localeCompare(b.label, 'fr') || a.province.localeCompare(b.province, 'fr'))
    .map(([id, { label, province, rows: groupRows }]) => ({ id, label, province, metrics: calculateReportMetrics(groupRows) }))
}
