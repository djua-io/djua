import { validCoordinates, type FieldSkill, type FieldTechnician, type OperationEvidence, type OperationsHistoryEntry } from './field-operations'

export const interventionStatuses = ['Nouveau', 'À qualifier', 'Affecté', 'En attente de contact', 'Intervention planifiée', 'En cours', 'En attente', 'Résolu', 'Clôturé'] as const
export type InterventionStatus = typeof interventionStatuses[number]
export type InterventionPriority = 'Critique' | 'Haute' | 'Normale'
export type MonitoringIncident = {
  id: string; installationId: string; client: string; phone: string; address: string; zone: string; latitude: string; longitude: string
  category: Exclude<FieldSkill, 'installation'>; problem: string; measurement: string; hypothesis: string; priority: InterventionPriority; detectedAt: string
}
export type InterventionTicket = MonitoringIncident & {
  ticketId: string; shopId?: string; status: InterventionStatus; technicianId: string; mode: 'Sur site' | 'À distance'; scheduledDate: string
  note: string; cause: string; solution: string; resolutionTechnician?: string; holdReason: string; closureVerified: boolean; evidence: OperationEvidence[]; history: OperationsHistoryEntry[]
}
export function interventionResolution(ticket: InterventionTicket) {
  return ticket.history.reduce<OperationsHistoryEntry | undefined>((latest, entry) => {
    if (!entry.action.startsWith('Statut : Résolu') || !Number.isFinite(Date.parse(entry.at))) return latest
    return !latest || Date.parse(entry.at) >= Date.parse(latest.at) ? entry : latest
  }, undefined)
}

export function completedInstallationInterventions(tickets: InterventionTicket[], installationId: string) {
  return tickets.filter(ticket => ticket.installationId === installationId && (ticket.status === 'Résolu' || ticket.status === 'Clôturé'))
    .map(ticket => ({ ticket, resolution: interventionResolution(ticket) }))
    .sort((a, b) => (b.resolution ? Date.parse(b.resolution.at) : Number.MIN_SAFE_INTEGER) - (a.resolution ? Date.parse(a.resolution.at) : Number.MIN_SAFE_INTEGER)
      || b.ticket.detectedAt.localeCompare(a.ticket.detectedAt) || a.ticket.ticketId.localeCompare(b.ticket.ticketId))
}
export function openIncidentTicket(tickets: InterventionTicket[], incident: Pick<MonitoringIncident, 'installationId' | 'category'>) {
  return tickets.find(ticket => ticket.installationId === incident.installationId && ticket.category === incident.category && ticket.status !== 'Clôturé')
}
export function technicianLoad(tickets: InterventionTicket[], technicianId: string) {
  return tickets.filter(ticket => ticket.technicianId === technicianId && ticket.status !== 'Clôturé' && ticket.status !== 'Résolu').length
}
export function matchingTechnicians(incident: MonitoringIncident, team: FieldTechnician[], tickets: InterventionTicket[], maximumTickets = 4) {
  return team.filter(person => person.available && person.zones.includes(incident.zone) && person.skills.includes(incident.category) && technicianLoad(tickets, person.id) < maximumTickets)
    .sort((a, b) => technicianLoad(tickets, a.id) - technicianLoad(tickets, b.id) || a.name.localeCompare(b.name, 'fr'))
}
export const interventionTransitions: Record<InterventionStatus, InterventionStatus[]> = {
    Nouveau: ['À qualifier', 'Affecté', 'En attente'], 'À qualifier': ['Affecté', 'En attente', 'Résolu'], Affecté: ['En attente de contact', 'Intervention planifiée', 'En cours', 'En attente', 'Résolu'],
    'En attente de contact': ['Intervention planifiée', 'En cours', 'En attente', 'Résolu'], 'Intervention planifiée': ['En cours', 'En attente'],
    'En cours': ['En attente', 'Résolu'], 'En attente': ['À qualifier', 'Affecté', 'En cours', 'Résolu'], Résolu: ['Clôturé', 'En cours'], Clôturé: [],
}
export function interventionTransitionError(ticket: InterventionTicket, target: InterventionStatus, policy = { requireGps: true, requireEvidence: false }): string | undefined {
  if (ticket.status !== target && !interventionTransitions[ticket.status].includes(target)) return 'Cette transition n’est pas disponible depuis le statut actuel.'
  if (target === 'En attente' && !ticket.holdReason.trim()) return 'Précisez le motif de mise en attente.'
  if (['Affecté', 'En attente de contact', 'Intervention planifiée', 'En cours'].includes(target) && !ticket.technicianId) return 'Affectez un technicien avant de poursuivre.'
  if (target === 'Intervention planifiée' && !ticket.scheduledDate) return 'Renseignez la date de l’intervention.'
  if (policy.requireGps && target === 'Intervention planifiée' && ticket.mode === 'Sur site' && !validCoordinates(ticket.latitude, ticket.longitude)) return 'Renseignez la localisation GPS avant de planifier une intervention sur site.'
  if (policy.requireEvidence && ['Résolu', 'Clôturé'].includes(target) && !ticket.evidence.length) return 'Ajoutez un justificatif avant de confirmer la résolution.'
  if ((target === 'Résolu' || target === 'Clôturé') && (!ticket.cause.trim() || !ticket.solution.trim())) return 'Documentez la cause confirmée et la solution appliquée.'
  if (target === 'Clôturé' && !ticket.closureVerified) return 'Vérifiez la résolution avant de valider la clôture.'
}
