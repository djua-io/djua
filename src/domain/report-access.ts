import type { ReportModule, ReportRow } from './reports'

export type ReportRole = 'admin' | 'shop-admin' | 'sales' | 'technician'
export type ReportPrincipal = { role: ReportRole; organizationId: string; userId: string; shopIds: string[]; technicianId?: string }
export type ReportShop = { id: string; organizationId: string; name: string; city: string; province: string }
export type ReportTerritoryFilters = { province: string; city: string; shopIds: string[] }
export const emptyReportTerritory: ReportTerritoryFilters = { province: '', city: '', shopIds: [] }
export function reportPermissions(principal: ReportPrincipal) {
  return { network: principal.role === 'admin', team: principal.role === 'admin' || principal.role === 'shop-admin', modules: (principal.role === 'technician' ? ['commissioning', 'installations', 'interventions'] : ['quotes', 'commissioning', 'installations', 'interventions']) as ReportModule[] }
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
    : (row.module === 'commissioning' || row.module === 'interventions') && (row.technicianId === principal.technicianId || row.installerId === principal.technicianId)))
  const installations = new Set([...assigned].map(row => row.installationId).filter(Boolean))
  return ownShops.filter(row => assigned.has(row) || row.module === 'installations' && installations.has(row.id))
}
export function authorizedReportShops(shops: ReportShop[], principal: ReportPrincipal) {
  return shops.filter(shop => shop.organizationId === principal.organizationId && (principal.role === 'admin' || principal.shopIds.includes(shop.id)))
}
export function filterReportTerritory(rows: ReportRow[], filters: ReportTerritoryFilters) {
  return rows.filter(row => (!filters.province || row.province === filters.province) && (!filters.city || row.city === filters.city) && (!filters.shopIds.length || !!row.shopId && filters.shopIds.includes(row.shopId)))
}
export function reportTerritorySummary(rows: ReportRow[], group: 'shopName' | 'city' | 'province') {
  const labels = [...new Set(rows.map(row => row[group] || 'Non renseigné'))].sort((a, b) => a.localeCompare(b, 'fr'))
  return labels.map(label => {
    const groupRows = rows.filter(row => (row[group] || 'Non renseigné') === label)
    return { label, quotes: groupRows.filter(row => row.module === 'quotes').length, commissioning: groupRows.filter(row => row.module === 'commissioning').length, installations: groupRows.filter(row => row.module === 'installations').length, interventions: groupRows.filter(row => row.module === 'interventions').length, openTickets: groupRows.filter(row => row.module === 'interventions' && !['Résolu', 'Clôturé'].includes(row.status)).length }
  })
}
