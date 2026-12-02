import { commissioningInstallers, commissioningStatus, type CommissioningGraceDays } from './commissioning'
import type { DashboardRecords } from './dashboard'
import { installationHasMissingData } from './dashboard'
import { getInstallationHeader, type InstallationSummary } from './installations'
import { quoteAmountInUsd } from './quotes'
import { interventionResolution } from './interventions'

export type OperationalReportModule = 'quotes' | 'commissioning' | 'installations' | 'interventions'
export type ReportModule = OperationalReportModule | 'kits'
export const reportModuleLabels: Record<ReportModule, string> = { quotes: 'Devis', commissioning: 'Mise en service', installations: 'Parc solaire', interventions: 'Interventions', kits: 'Kits' }
export const reportOverviewMetricIds = ['quotes-total', 'commissioning-total', 'installations-total', 'interventions-total']
export type ReportRow = {
  id: string; module: ReportModule; client: string; zone: string; status: string; technicianId: string; date: string; detail: string
  organizationId?: string; shopId?: string; shopName?: string; city?: string; province?: string; salesRepresentativeId?: string; installerId?: string; installerIds?: string[]; installationId?: string; quoteId?: string
  amount?: number; checks?: number; hasBox?: boolean; boxAssociated?: boolean; priority?: string; category?: string; mode?: string; kit?: string
  kitSale?: { quantity: number; value: number; paid: number; balance: number; cancelled: boolean }
  missingData?: boolean; productionIssue?: boolean; consumptionIssue?: boolean; integrityIssue?: boolean; resolutionHours?: number; connection?: 'online' | 'offline'; installationStatus?: InstallationSummary['status']
}
export type ReportFilters = { start: string; end: string; zone: string; technician: string; search: string; status: string; priority: string; category: string; kit: string }
export const emptyReportFilters: ReportFilters = { start: '', end: '', zone: '', technician: '', search: '', status: '', priority: '', category: '', kit: '' }
const fold = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function quoteDateKey(value: string) {
  const match = fold(value).match(/^(\d{1,2})\s+(\S+)\s+(\d{4})$/)
  const months = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre']
  if (!match || !months.includes(match[2])) return ''
  return `${match[3]}-${String(months.indexOf(match[2]) + 1).padStart(2, '0')}-${match[1].padStart(2, '0')}`
}
export function buildReportRows(data: DashboardRecords, today: string, graceDays: CommissioningGraceDays = 0): ReportRow[] {
  const zones = [...new Set([...data.commissions.map(row => row.zone), ...data.installations.map(row => row.location), 'Lingwala'])].filter(Boolean)
  return [
    ...data.quotes.map(row => ({ id: row.id, quoteId: row.id, shopId: row.shopId, salesRepresentativeId: row.salesRepresentativeId, module: 'quotes' as const, client: row.client, zone: zones.find(zone => fold(row.address).includes(fold(zone))) || row.city.split(',')[0], status: row.status, technicianId: '', date: quoteDateKey(row.date), detail: row.type, amount: quoteAmountInUsd(row) })),
    ...data.commissions.map(row => ({ id: row.id, installationId: row.installationId, quoteId: row.quoteId, shopId: row.shopId || row.acceptedQuote?.shopId, salesRepresentativeId: row.kitSubscription?.sellerId || row.acceptedQuote?.salesRepresentativeId, installerId: row.technicianId, installerIds: commissioningInstallers(row), module: 'commissioning' as const, client: row.client, zone: row.zone, status: commissioningStatus(row, today, graceDays), technicianId: row.assigneeId || row.technicianId, date: row.history.map(entry => entry.at).sort()[0]?.slice(0, 10) || '', detail: `${row.scheduledDate || 'Date à définir'} · ${row.kit}`, kit: row.kit, checks: row.checks.length, hasBox: row.hasBox, boxAssociated: !!row.boxId })),
    ...data.installations.map(row => ({ id: row.id, module: 'installations' as const, client: row.client, zone: row.location, status: installationHasMissingData(row) ? 'Sans données' : row.global, installationStatus: row.status, technicianId: '', date: '', detail: row.last, connection: getInstallationHeader(row.id).connection, missingData: installationHasMissingData(row), productionIssue: !installationHasMissingData(row) && row.production !== 'Normale', consumptionIssue: !installationHasMissingData(row) && row.consumption !== 'Normale', integrityIssue: !installationHasMissingData(row) && row.integrityNeedsCheck })),
    ...data.tickets.map(row => {
      const resolvedAt = interventionResolution(row)?.at
      const hours = resolvedAt ? (Date.parse(resolvedAt) - Date.parse(row.detectedAt)) / 3600000 : NaN
      return { id: row.ticketId, shopId: row.shopId, installationId: row.installationId, module: 'interventions' as const, client: row.client, zone: row.zone, status: row.status, technicianId: row.technicianId, date: row.detectedAt.slice(0, 10), detail: row.problem, priority: row.priority, category: row.category, mode: row.mode, resolutionHours: ['Résolu', 'Clôturé'].includes(row.status) && Number.isFinite(hours) && hours >= 0 ? hours : undefined }
    }),
  ]
}
/** Dates select creation/detection cohorts. Monitoring is an explicitly current snapshot. */
export function filterReportRows(rows: ReportRow[], filters: ReportFilters, modules: ReportModule[]) {
  const query = fold(filters.search.trim())
  return rows.filter(row => modules.includes(row.module)
    && (row.module === 'installations' || ((!filters.start || row.date >= filters.start) && (!filters.end || !!row.date && row.date <= filters.end)))
    && (!filters.zone || row.zone === filters.zone)
    && (!filters.technician || (['commissioning', 'interventions'].includes(row.module) && (filters.technician === 'unassigned' ? !row.technicianId : (row.technicianId === filters.technician || row.installerIds?.includes(filters.technician)))))
    && (!filters.status || row.status === filters.status)
    && (!filters.priority || row.priority === filters.priority)
    && (!filters.category || row.category === filters.category)
    && (!filters.kit || row.kit === filters.kit)
    && (!query || fold(`${row.id} ${row.client} ${row.zone} ${row.detail}`).includes(query)))
}
export const ticketIsOpen = (row: ReportRow) => row.module === 'interventions' && !['Résolu', 'Clôturé'].includes(row.status)
export type ReportMetric = { id: string; label: string; value: number | null; unit: 'number' | 'percent' | 'usd' | 'hours'; detail: string; module: ReportModule }
export function calculateReportMetrics(rows: ReportRow[]): ReportMetric[] {
  const q = rows.filter(row => row.module === 'quotes'), c = rows.filter(row => row.module === 'commissioning'), p = rows.filter(row => row.module === 'installations'), t = rows.filter(row => row.module === 'interventions')
  const count = (items: ReportRow[], status: string) => items.filter(row => row.status === status).length
  const ratio = (n: number, total: number) => total ? n / total * 100 : null
  const resolved = t.filter(row => ['Résolu', 'Clôturé'].includes(row.status))
  const durations = resolved.flatMap(row => row.resolutionHours === undefined ? [] : [row.resolutionHours])
  const kitSales = rows.flatMap(row => row.module === 'kits' && row.kitSale && !row.kitSale.cancelled ? [row.kitSale] : [])
  const kitMoney = (key: 'value' | 'paid' | 'balance') => kitSales.reduce((sum, sale) => sum + sale[key], 0) / 100
  return [
    { id: 'quotes-total', module: 'quotes', label: 'Devis créés', value: q.length, unit: 'number', detail: `${count(q, 'Partagé')} partagés · ${count(q, 'Brouillon')} brouillons` },
    { id: 'quotes-accepted', module: 'quotes', label: 'Devis acceptés', value: count(q, 'Accepté'), unit: 'number', detail: 'Statut actuel des devis de la période' },
    { id: 'quotes-conversion', module: 'quotes', label: 'Taux d’acceptation', value: ratio(count(q, 'Accepté'), count(q, 'Accepté') + count(q, 'Refusé')), unit: 'percent', detail: 'Acceptés / (acceptés + refusés)' },
    { id: 'quotes-value', module: 'quotes', label: 'Valeur des devis', value: q.reduce((sum, row) => sum + (row.amount || 0), 0), unit: 'usd', detail: 'Montants proposés, hors encaissements' },
    { id: 'commissioning-total', module: 'commissioning', label: 'Dossiers de mise en service', value: c.length, unit: 'number', detail: `${c.filter(row => row.status !== 'Terminée').length} ouverts · ${count(c, 'Terminée')} terminés` },
    { id: 'commissioning-success', module: 'commissioning', label: 'Taux de mise en service', value: ratio(count(c, 'Terminée'), c.length), unit: 'percent', detail: 'Terminées / dossiers créés sur la période' },
    { id: 'commissioning-unplanned', module: 'commissioning', label: 'À planifier', value: count(c, 'À planifier'), unit: 'number', detail: 'Dossiers à organiser' },
    { id: 'commissioning-planned', module: 'commissioning', label: 'Planifiées', value: count(c, 'Planifiée'), unit: 'number', detail: 'Rendez-vous aujourd’hui ou à venir' },
    { id: 'commissioning-ready', module: 'commissioning', label: 'En retard', value: count(c, 'En retard'), unit: 'number', detail: 'Date prévue dépassée, fin non confirmée' },
    { id: 'commissioning-completed', module: 'commissioning', label: 'Terminées', value: count(c, 'Terminée'), unit: 'number', detail: 'Installations confirmées' },
    { id: 'commissioning-box', module: 'commissioning', label: 'Box associées', value: ratio(c.filter(row => row.hasBox && row.boxAssociated).length, c.filter(row => row.hasBox).length), unit: 'percent', detail: 'Parmi les dossiers équipés d’une box' },
    { id: 'installations-total', module: 'installations', label: 'Installations suivies', value: p.length, unit: 'number', detail: `${count(p, 'Critique')} critiques · ${count(p, 'Sans données')} sans données` },
    { id: 'installations-recent', module: 'installations', label: 'Données récentes', value: ratio(p.filter(row => !row.missingData).length, p.length), unit: 'percent', detail: 'Dernière mesure ≤ 24 h · instantané actuel' },
    { id: 'installations-energy', module: 'installations', label: 'Anomalies énergétiques', value: p.filter(row => row.productionIssue || row.consumptionIssue).length, unit: 'number', detail: 'Production ou consommation inhabituelle' },
    { id: 'installations-integrity', module: 'installations', label: 'Intégrité à vérifier', value: p.filter(row => row.integrityIssue).length, unit: 'number', detail: 'Signal exploitable · hors absence de données' },
    { id: 'interventions-total', module: 'interventions', label: 'Tickets détectés', value: t.length, unit: 'number', detail: `${t.filter(ticketIsOpen).length} ouverts · ${count(t, 'Clôturé')} clôturés` },
    { id: 'interventions-open', module: 'interventions', label: 'Tickets ouverts', value: t.filter(ticketIsOpen).length, unit: 'number', detail: 'Tickets en attente de résolution' },
    { id: 'interventions-unassigned', module: 'interventions', label: 'Tickets à affecter', value: t.filter(row => ticketIsOpen(row) && !row.technicianId).length, unit: 'number', detail: `${t.filter(row => ticketIsOpen(row) && row.priority === 'Critique').length} ouverts en priorité critique` },
    { id: 'interventions-remote', module: 'interventions', label: 'Résolutions à distance', value: ratio(resolved.filter(row => row.mode === 'À distance').length, resolved.length), unit: 'percent', detail: 'Résolus ou clôturés à distance / tous résolus' },
    { id: 'interventions-resolution', module: 'interventions', label: 'Délai moyen de résolution', value: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null, unit: 'hours', detail: `${durations.length}/${resolved.length} résolutions avec horodatage exploitable` },
    { id: 'kits-sold', module: 'kits', label: 'Kits souscrits', value: kitSales.reduce((sum, sale) => sum + sale.quantity, 0), unit: 'number', detail: `${kitSales.filter(sale => sale.balance > 0).length} abonnements en cours · ${kitSales.filter(sale => sale.balance === 0).length} soldés` },
    { id: 'kits-value', module: 'kits', label: 'Valeur des abonnements', value: kitMoney('value'), unit: 'usd', detail: 'Montant total des abonnements en cours et soldés' },
    { id: 'kits-paid', module: 'kits', label: 'Montant encaissé', value: kitMoney('paid'), unit: 'usd', detail: 'Versements reçus sur ces abonnements' },
    { id: 'kits-balance', module: 'kits', label: 'Solde à encaisser', value: kitMoney('balance'), unit: 'usd', detail: 'Montant restant dû sur ces abonnements' },
  ]
}
export function reportBreakdown(rows: ReportRow[], key: 'status' | 'zone' | 'technicianId' | 'category' | 'priority') {
  const groups = new Map<string, number>()
  rows.forEach(row => { const label = row[key] || 'Non renseigné'; groups.set(label, (groups.get(label) || 0) + 1) })
  return [...groups].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'fr'))
}
export function reportTimeline(rows: ReportRow[], granularity: 'day' | 'week' | 'month') {
  const groups = new Map<string, Record<ReportModule, number>>()
  rows.filter(row => row.date).forEach(row => {
    let key = row.date
    if (granularity === 'month') key = key.slice(0, 7)
    if (granularity === 'week') { const day = new Date(key + 'T12:00:00Z'); day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7); key = day.toISOString().slice(0, 10) }
    const group = groups.get(key) || { quotes: 0, commissioning: 0, installations: 0, interventions: 0, kits: 0 }
    group[row.module]++; groups.set(key, group)
  })
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([date, counts]) => ({ date, counts }))
}
