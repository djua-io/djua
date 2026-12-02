import { commissioningStatus, type CommissioningGraceDays, type CommissioningRecord } from './commissioning'
import type { InstallationSummary } from './installations'
import type { InterventionTicket } from './interventions'
import type { QuoteDirectoryEntry } from './quotes'

export type DashboardRecords = { quotes: QuoteDirectoryEntry[]; commissions: CommissioningRecord[]; installations: InstallationSummary[]; tickets: InterventionTicket[] }
export const installationHasMissingData = (installation: InstallationSummary) => installation.lastDataAgeMinutes > 1440 || installation.global === 'Données indisponibles'
const installationIsCritical = (installation: InstallationSummary) => !installationHasMissingData(installation) && installation.global === 'Critique'

/** Derive the overview from the module records without changing their order. */
export function getDashboardOverview({ quotes, commissions, installations, tickets }: DashboardRecords, today: string, graceDays: CommissioningGraceDays = 0) {
  const quoteOrder = ['Partagé', 'Expiré', 'Finalisé', 'Brouillon']
  const quotesToFollow = quotes.filter(quote => quoteOrder.includes(quote.status)).sort((a, b) => quoteOrder.indexOf(a.status) - quoteOrder.indexOf(b.status) || a.id.localeCompare(b.id))
  const commissionOrder = ['En retard', 'À planifier', 'Planifiée']
  const commissionsOpen = commissions.map(record => ({ ...record, status: commissioningStatus(record, today, graceDays) })).filter(record => record.status !== 'Terminée').sort((a, b) => commissionOrder.indexOf(a.status) - commissionOrder.indexOf(b.status) || a.scheduledDate.localeCompare(b.scheduledDate) || a.id.localeCompare(b.id))
  const installationsToCheck = installations.filter(installation => installation.status !== 'normal' || installationHasMissingData(installation) || installation.production !== 'Normale' || installation.consumption !== 'Normale' || installation.positionNeedsCheck || installation.integrityNeedsCheck).sort((a, b) => {
    const rank = (item: InstallationSummary) => installationIsCritical(item) ? 0 : installationHasMissingData(item) ? 1 : 2
    return rank(a) - rank(b) || a.id.localeCompare(b.id)
  })
  const ticketsOpen = tickets.filter(ticket => ticket.status !== 'Clôturé' && ticket.status !== 'Résolu')
  const ticketsToClose = tickets.filter(ticket => ticket.status === 'Résolu')
  const ticketRank = (ticket: InterventionTicket) => ticket.status === 'Résolu' ? 40 : ({ Critique: 0, Haute: 10, Normale: 20 }[ticket.priority] + (ticket.technicianId ? 5 : 0))
  const ticketsToHandle = [...ticketsOpen, ...ticketsToClose].sort((a, b) => ticketRank(a) - ticketRank(b) || a.detectedAt.localeCompare(b.detectedAt) || a.ticketId.localeCompare(b.ticketId))
  return {
    quotesToFollow,
    sharedQuotes: quotes.filter(quote => quote.status === 'Partagé').length,
    draftQuotes: quotes.filter(quote => quote.status === 'Brouillon').length,
    commissionsOpen,
    commissionsToPlan: commissionsOpen.filter(record => record.status === 'À planifier').length,
    commissionsLate: commissionsOpen.filter(record => record.status === 'En retard').length,
    installationsToCheck,
    criticalInstallations: installations.filter(installationIsCritical).length,
    installationsWithoutData: installations.filter(installationHasMissingData).length,
    ticketsOpen, ticketsToClose, ticketsToHandle,
    unassignedTickets: ticketsOpen.filter(ticket => !ticket.technicianId).length,
    criticalTickets: ticketsOpen.filter(ticket => ticket.priority === 'Critique').length,
  }
}
export type DashboardOverview = ReturnType<typeof getDashboardOverview>
