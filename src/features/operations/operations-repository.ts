import { commissioningDate, commissioningInstallerFields, commissioningInstallers, commissioningStatus, nextCommissioningInstallationId, normalizeCommissioningRecord, type CommissioningRecord } from '../../domain/commissioning'
import { identityName, type IdentityUser, type IdentityWork } from '../../domain/identity-access'
import type { InterventionTicket } from '../../domain/interventions'
import { canViewOwnedRecord, demoOrganizationId, demoRecordShop, demoTechnicianIdentity, workspaceManager, workspaceShopId } from '../../domain/workspace-access'
import { browserStorage } from '../../shared/lib/browser-storage'
import { organizationStorageKey, workspaceActor, workspaceMembers } from '../access/workspace'
import { commissionedInstallation } from '../../domain/commissioned-installations'
import { installationShop, readCommissionedInstallations, saveCommissionedInstallations } from '../installations'
import { readCommissioningSettings, readWorkspaceSettings } from '../settings/data'
import { demoCommissions, demoTickets, historyEntry } from './operations-data'
import { withCommissioningQuote } from './commissioning-quote'

const commissioningKey = 'djua-commissioning-v1'
const interventionKey = 'djua-interventions-v1'
const organization = () => workspaceActor()?.organizationId ?? demoOrganizationId
const openTicket = (ticket: InterventionTicket) => ticket.status !== 'Clôturé'

function allCommissions(organizationId = organization()) {
  const demo = organizationId === demoOrganizationId
  return browserStorage.get<CommissioningRecord[]>(organizationStorageKey(organizationId, commissioningKey), demo ? demoCommissions() : [])
    .map(record => normalizeCommissioningRecord(demo ? withCommissioningQuote(record) : record))
    .map(record => ({ ...record, shopId: workspaceShopId(record.shopId || record.acceptedQuote?.shopId) || (demo ? demoRecordShop(record.id) || demoRecordShop(record.quoteId) : '') }))
}

function allTickets(organizationId = organization()) {
  const demo = organizationId === demoOrganizationId
  return browserStorage.get<InterventionTicket[]>(organizationStorageKey(organizationId, interventionKey), demo ? demoTickets() : [])
    .map(ticket => ({ ...ticket, shopId: workspaceShopId(ticket.shopId) || installationShop(ticket.installationId, organizationId) }))
}

const technicianIdentity = (id: string, organizationId = organization()) => organizationId === demoOrganizationId ? demoTechnicianIdentity(id) : id
export const commissioningAssignee = (record: CommissioningRecord) => record.assigneeId || technicianIdentity(record.technicianId)
const installerIdentities = (record: CommissioningRecord, org = organization()) => [...new Set(commissioningInstallers(record).map(id => technicianIdentity(id, org)))]
function canReadCommission(record: CommissioningRecord, actor = workspaceActor()) {
  return !actor || canViewOwnedRecord(actor, record.shopId || '', commissioningAssignee(record)) ||
    (actor.role === 'technician' && installerIdentities(record).some(id => canViewOwnedRecord(actor, record.shopId || '', id))) ||
    (actor.role === 'sales' && !!record.kitSubscription && canViewOwnedRecord(actor, record.shopId || '', record.kitSubscription.sellerId))
}
function canReadTicket(ticket: InterventionTicket, actor = workspaceActor()) {
  return !actor || canViewOwnedRecord(actor, ticket.shopId || '', technicianIdentity(ticket.technicianId))
}

export const readCommissions = () => allCommissions().filter(record => canReadCommission(record))
export const readTickets = () => allTickets().filter(ticket => canReadTicket(ticket))
export const readAssignedInstallationIds = () => new Set([...readCommissions().map(record => record.installationId), ...readTickets().map(ticket => ticket.installationId)])

const notify = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event('djua-operations-changed')) }
function writeCommissions(records: CommissioningRecord[], org = organization()) { browserStorage.set(organizationStorageKey(org, commissioningKey), records); notify() }
function writeTickets(tickets: InterventionTicket[], org = organization()) { browserStorage.set(organizationStorageKey(org, interventionKey), tickets); notify() }

function checkInstallerChange(shopId: string, technicianId: string) {
  const actor = workspaceActor()
  if (!actor) return
  if (!workspaceManager(actor)) throw new Error('Seul un responsable peut modifier une affectation.')
  if (technicianId && !workspaceMembers().some(user => user.id === technicianIdentity(technicianId) && user.role === 'technician' && user.status === 'active' && !user.mustChangePassword && user.shopIds.includes(shopId))) {
    throw new Error('Sélectionnez un technicien actif de ce shop.')
  }
}

export function createCommission(record: CommissioningRecord) {
  const current = allCommissions(), actor = workspaceActor()
  if (record.kitSubscription && !workspaceManager(actor)) throw new Error('Seul un responsable peut créer la mise en service d’un kit.')
  if (actor && (actor.role === 'technician' || !canReadCommission(record, actor))) throw new Error('Ce dossier ne relève pas de votre périmètre.')
  const existing = current.find(item => record.kitSubscription ? item.kitSubscription?.id === record.kitSubscription.id : item.quoteId === record.quoteId && !!record.quoteId)
  if (existing) {
    if (!canReadCommission(existing, actor)) throw new Error('Ce dossier ne relève pas de votre périmètre.')
    return existing
  }
  for (const id of installerIdentities(record)) checkInstallerChange(record.shopId || '', id)
  if (current.some(item => item.id === record.id)) throw new Error('Cette référence de dossier existe déjà.')
  const usedIds = [...current.map(item => item.installationId), ...readCommissionedInstallations().map(item => item.summary.id)]
  const saved = usedIds.includes(record.installationId) ? { ...record, installationId: nextCommissioningInstallationId(usedIds) } : record
  writeCommissions([saved, ...current])
  return saved
}

export function publishValidatedCommissions(records: CommissioningRecord[]) {
  const registered = readCommissionedInstallations()
  const missing = records.filter(record => record.status === 'Terminée' && !registered.some(item => item.summary.id === record.installationId))
  if (missing.length) saveCommissionedInstallations([...registered, ...missing.map(commissionedInstallation)])
}

export function saveCommissioningUpdate(next: CommissioningRecord) {
  const current = allCommissions(), previous = current.find(record => record.id === next.id), actor = workspaceActor()
  if (!previous || !canReadCommission(previous, actor)) throw new Error('Ce dossier ne relève pas de votre périmètre.')
  if (actor?.role === 'sales' && JSON.stringify(next.workflow?.handover) !== JSON.stringify(previous.workflow?.handover)) {
    throw new Error('Seul un technicien ou un responsable peut consigner les contrôles de réception.')
  }
  const installers = installerIdentities(next), originalInstallers = installerIdentities(previous)
  if (JSON.stringify(installers) !== JSON.stringify(originalInstallers)) {
    if (!workspaceManager(actor)) throw new Error('Seul un responsable peut modifier une affectation.')
    for (const id of installers.filter(id => !originalInstallers.includes(id))) checkInstallerChange(previous.shopId, id)
  }
  if (next.status === 'Terminée' && previous.status !== 'Terminée' && !workspaceManager(actor)) throw new Error('Seul un responsable peut terminer ce dossier.')
  if (next.status === 'Terminée' && next.hasBox && next.boxId.trim() && current.some(record => record.id !== next.id && record.hasBox && record.boxId.trim() === next.boxId.trim())) throw new Error('Cette box est déjà associée à un autre dossier.')
  const assigneeId = previous.assigneeId && originalInstallers.includes(previous.assigneeId) && !installers.includes(previous.assigneeId) ? installers[0] : previous.assigneeId
  const record = { ...next, shopId: previous.shopId, assigneeId }
  const previousPark = readCommissionedInstallations()
  if (record.status === 'Terminée') saveCommissionedInstallations([...previousPark.filter(item => item.summary.id !== record.installationId), commissionedInstallation(record)])
  try { writeCommissions(current.map(item => item.id === record.id ? record : item)) }
  catch (error) { if (record.status === 'Terminée') saveCommissionedInstallations(previousPark); throw error }
}

export function saveTicket(next: InterventionTicket) {
  const current = allTickets(), previous = current.find(ticket => ticket.ticketId === next.ticketId), actor = workspaceActor()
  const shopId = previous?.shopId || installationShop(next.installationId, organization())
  if (previous ? !canReadTicket(previous, actor) : !workspaceManager(actor) || !!actor && !canViewOwnedRecord(actor, shopId, '')) throw new Error('Ce ticket ne relève pas de votre périmètre.')
  if (next.technicianId !== (previous?.technicianId ?? '')) checkInstallerChange(shopId, next.technicianId)
  if (next.status === 'Clôturé' && previous?.status !== 'Clôturé' && !workspaceManager(actor)) throw new Error('Seul un responsable peut clôturer ce ticket.')
  const ticket = { ...next, shopId }
  writeTickets(previous ? current.map(item => item.ticketId === ticket.ticketId ? ticket : item) : [ticket, ...current])
}

export function readWorkspaceWork(organizationId: string): IdentityWork[] {
  const policy = readWorkspaceSettings()
  const today = commissioningDate(new Date().toISOString(), policy.organization.timezone)
  const commissioning = readCommissioningSettings(policy.commissioning)
  return [
    ...allCommissions(organizationId).map(record => ({ id: record.id, organizationId, shopId: record.shopId, kind: 'commissioning' as const, client: record.client, subject: record.kit, status: commissioningStatus(record, today, commissioning(record.shopId).graceDays), assigneeId: record.assigneeId || technicianIdentity(record.technicianId, organizationId), installerId: technicianIdentity(record.technicianId, organizationId), installerIds: installerIdentities(record, organizationId), completed: record.status === 'Terminée' })),
    ...allTickets(organizationId).map(ticket => ({ id: ticket.ticketId, organizationId, shopId: ticket.shopId, kind: 'intervention' as const, client: ticket.client, subject: ticket.problem, status: ticket.status, assigneeId: technicianIdentity(ticket.technicianId, organizationId), completed: !openTicket(ticket) })),
  ]
}

export function assignWorkspaceWork(work: IdentityWork, user: IdentityUser, actor: IdentityUser) {
  const entry = historyEntry(`Affectation : ${identityName(user)}.`, identityName(actor))
  if (work.kind === 'commissioning') {
    const records = allCommissions(work.organizationId), record = records.find(item => item.id === work.id)
    if (!record || record.status === 'Terminée') throw new Error('Ce dossier ne peut plus être réaffecté.')
    const installers = user.role === 'technician' ? commissioningInstallerFields([user.id, ...installerIdentities(record, work.organizationId).slice(1)]) : {}
    writeCommissions(records.map(item => item.id === work.id ? { ...record, ...installers, assigneeId: user.id, history: [entry, ...record.history] } : item), work.organizationId)
  } else {
    const tickets = allTickets(work.organizationId), ticket = tickets.find(item => item.ticketId === work.id)
    if (!ticket || !openTicket(ticket)) throw new Error('Ce ticket ne peut plus être réaffecté.')
    const status = ['Nouveau', 'À qualifier', 'En attente'].includes(ticket.status) ? 'Affecté' : ticket.status
    writeTickets(tickets.map(item => item.ticketId === work.id ? { ...ticket, technicianId: user.id, status, history: [entry, ...ticket.history] } : item), work.organizationId)
  }
}
