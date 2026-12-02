import { readCommissioningSettings, readWorkspaceSettings } from '../settings/data'
import { commissioningDate } from '../../domain/commissioning'
import { kitSaleBalance, kitSalePaid, kitSaleReference, kitSaleStatus, kitSaleTotal } from '../../domain/kits'
import { demoOrganizationId, demoRecordShop } from '../../domain/workspace-access'
import { readCommissionedInstallations, readInstallationRecords } from '../installations'
import { readKitSales } from '../kits/data'
import { commissioningAssignee, readCommissions, readTickets } from '../operations/data'
import { readQuotesForOverview } from '../quotes'
import { quoteOwner, quoteShop } from '../quotes/data'
import { buildReportRows, type ReportRow } from '../../domain/reports'
import { authorizeReportRows, type ReportPrincipal } from '../../domain/report-access'
import { attachReportScope, reportPrincipal } from './report-directory'

// Reuse the same authorized record sources as the workspace and its exports.
export function readReportRows() {
  const principal = reportPrincipal()
  if (!principal.organizationId) return []
  const policy = readWorkspaceSettings()
  const quotes = principal.role === 'technician' ? [] : readQuotesForOverview().map(quote => ({ ...quote, shopId: quoteShop(quote), salesRepresentativeId: quoteOwner(quote) }))
  const commissions = readCommissions().map(record => ({ ...record, assigneeId: commissioningAssignee(record) }))
  const commissioning = readCommissioningSettings(policy.commissioning)
  const rows = buildReportRows({ quotes, commissions, installations: readInstallationRecords(), tickets: readTickets() },
    commissioningDate(new Date().toISOString(), policy.organization.timezone), shopId => commissioning(shopId).graceDays)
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

export async function readKitReportRows(principal: ReportPrincipal) {
  const { organization, directory } = readWorkspaceSettings()
  const shops = new Map(directory.shops.map(shop => [shop.id, shop]))
  const sales = await readKitSales(principal.userId)
  const rows: ReportRow[] = sales.map(sale => {
    const shop = shops.get(sale.shopId)
    return {
      id: kitSaleReference(sale.id), module: 'kits', client: sale.customer,
      zone: shop?.commune || shop?.city || 'Non renseignée', status: kitSaleStatus(sale), technicianId: '',
      date: commissioningDate(sale.at, organization.timezone), detail: `${sale.kitName} · ${sale.sku}`,
      shopId: sale.shopId, salesRepresentativeId: sale.sellerId, kit: sale.kitName,
      kitSale: {
        quantity: sale.quantity, value: kitSaleTotal(sale), paid: kitSalePaid(sale),
        balance: kitSaleBalance(sale), cancelled: Boolean(sale.cancellation),
      },
    }
  })
  return authorizeReportRows(attachReportScope(rows, principal, directory.shops), principal)
}
