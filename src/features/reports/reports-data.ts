import { readWorkspaceSettings } from '../settings/data'
import { commissioningDate } from '../../domain/commissioning'
import { demoOrganizationId, demoRecordShop } from '../../domain/workspace-access'
import { readCommissionedInstallations, readInstallationRecords } from '../installations'
import { commissioningAssignee, readCommissions, readTickets } from '../operations/data'
import { readQuotesForOverview } from '../quotes'
import { quoteOwner, quoteShop } from '../quotes/data'
import { buildReportRows } from '../../domain/reports'
import { authorizeReportRows } from '../../domain/report-access'
import { attachReportScope, reportPrincipal } from './report-directory'

// Reuse the same authorized record sources as the workspace and its exports.
export function readReportRows() {
  const principal = reportPrincipal()
  if (!principal.organizationId) return []
  const policy = readWorkspaceSettings()
  const quotes = principal.role === 'technician' ? [] : readQuotesForOverview().map(quote => ({ ...quote, shopId: quoteShop(quote), salesRepresentativeId: quoteOwner(quote) }))
  const commissions = readCommissions().map(record => ({ ...record, assigneeId: commissioningAssignee(record) }))
  const rows = buildReportRows({ quotes, commissions, installations: readInstallationRecords(), tickets: readTickets() },
    commissioningDate(new Date().toISOString(), policy.organization.timezone), policy.commissioning.graceDays)
  const scoped = attachReportScope(rows, principal, policy.directory.shops)
  if (principal.role !== 'sales') return authorizeReportRows(scoped, principal)

  const installations = new Map(readCommissionedInstallations().map(record => [record.summary.id, record]))
  const quoteOwners = new Map(quotes.map(quote => [quote.id, quote.salesRepresentativeId]))
  return authorizeReportRows(scoped.map(row => {
    if (row.module !== 'installations') return row
    const record = installations.get(row.id)
    const demoOwner = !record && principal.organizationId === demoOrganizationId && demoRecordShop(row.id) === 'demo-gombe' ? 'sales' : undefined
    return { ...row, salesRepresentativeId: record?.ownerId || quoteOwners.get(record?.quoteId || '') || demoOwner }
  }), principal)
}
