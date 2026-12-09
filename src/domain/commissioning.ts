import { type OperationEvidence, type OperationsHistoryEntry } from './field-operations'
import type { QuoteDirectoryEntry } from './quotes'
import type { CommissioningAddressDetails } from './commissioning-address'
import { kitSaleReference, type KitSale } from './kits'
import { scheduledDateError } from './client-contact'

export const commissioningStatuses = ['À planifier', 'Planifiée', 'En retard', 'Terminée'] as const
export type CommissioningStatus = typeof commissioningStatuses[number]
export const commissioningSiteChecks = [
  { id: 'arrival', label: 'Arrivée sur site et contrôle d’accès' },
  { id: 'panels', label: 'Panneaux solaires installés' },
  { id: 'battery', label: 'Batterie installée' },
  { id: 'inverter', label: 'Onduleur raccordé' },
  { id: 'connections', label: 'Connexions électriques vérifiées' },
  { id: 'report', label: 'Compte rendu de pose complété' },
] as const
export type CommissioningReadings = { source: 'manual' | 'demo'; production: string; battery: string; consumption: string; observedAt: string; communicationConfirmed: boolean; gpsConfirmed: boolean }
export const handoverChecks = {
  mounting: 'Fixations et supports',
  cables: 'Cheminement et raccordement des câbles',
  protection: 'Dispositifs de protection et de coupure',
  earthing: 'Mise à la terre et continuité',
  functional: 'Essais de fonctionnement et de secours',
} as const
export type HandoverCheck = keyof typeof handoverChecks
export type HandoverResult = { outcome: '' | 'passed' | 'failed' | 'na'; details: string; at?: string; author?: string }
export type CommissioningHandover = Partial<Record<HandoverCheck, HandoverResult>>
export const handoverResultLabels = { '': 'À renseigner', passed: 'Conforme', failed: 'Non conforme', na: 'Non applicable' } as const
export type CommissioningWorkflow = {
  version: 2; preparation?: string[]; site: string[]; timeSlot: string; holdCategory: string
  resumeStatus?: string
  readings: CommissioningReadings | null; finalConfirmed: boolean; validatedAt?: string; validatedBy?: string; planningNote?: string
  handover?: CommissioningHandover
}
export const commissioningChecks = [
  { id: 'equipment', label: 'Équipements installés et contrôlés' },
  { id: 'tests', label: 'Tests de fonctionnement réalisés' },
  { id: 'handover', label: 'Prise en main effectuée avec le client' },
  { id: 'record', label: 'Dossier et relevés de contrôle complétés' },
] as const
export type CommissioningRecord = {
  id: string; installationId: string; quoteId: string; client: string; phone: string; address: string; zone: string; kit: string
  status: CommissioningStatus; technicianId: string; additionalInstallerIds?: string[]; assigneeId?: string; shopId?: string; scheduledDate: string; latitude: string; longitude: string
  hasBox: boolean; boxId: string; checks: string[]; note: string; holdReason: string; evidence: OperationEvidence[]; history: OperationsHistoryEntry[]
  workflow?: CommissioningWorkflow
  acceptedQuote?: QuoteDirectoryEntry
  kitSubscription?: Pick<KitSale, 'id' | 'sku' | 'kitName' | 'quantity' | 'sellerId'>
  addressDetails?: CommissioningAddressDetails
}

/** The accepted commercial document is retained independently of later quote edits. */
export function createCommissioningFromAcceptedQuote(quote: QuoteDirectoryEntry, records: CommissioningRecord[], options: CommissioningCreationOptions): CommissioningRecord {
  if (quote.status !== 'Accepté') throw new Error('Le devis doit être accepté avant de créer un dossier de mise en service.')
  if (quote.technicalReview && quote.technicalReview.state !== 'approved') throw new Error('La revue technique du devis doit être validée.')
  const existing = records.find(record => record.quoteId === quote.id)
  if (existing) return existing
  if (!quote.items?.length || quote.items.some(item => !Number.isFinite(item.quantity) || item.quantity <= 0 || !Number.isFinite(item.unitPrice) || item.unitPrice < 0)) throw new Error('Le devis accepté doit contenir le détail des équipements et prestations.')
  const addressDetails = quote.siteAddress && { ...quote.siteAddress }
  return {
    ...newCommissioningRecord(records, options, `Dossier créé depuis le devis accepté ${quote.id}.`), quoteId: quote.id,
    client: quote.client, phone: quote.phone, address: quote.address, addressDetails, zone: addressDetails?.commune || ['Gombe', 'Ngaliema', 'Limete', 'Kintambo', 'Lemba'].find(zone => quote.address.includes(zone)) || 'Kinshasa',
    kit: quote.system || quote.items.filter(item => ['panels', 'battery', 'inverter'].includes(item.kind)).map(item => `${item.quantity} ${item.name}`).join(' · '),
    acceptedQuote: structuredClone(quote),
  }
}

export type CommissioningPlanning = { scheduledDate: string; timeSlot: string; installerIds: string[] }
type CommissioningCreationOptions = { at: string; author: string; hasBox: boolean; technicianId?: string; scheduledDate?: string; timeSlot?: string; installerIds?: string[] }

export function commissioningInstallers(record: Pick<CommissioningRecord, 'technicianId' | 'additionalInstallerIds'>) {
  return [...new Set([record.technicianId, ...(record.additionalInstallerIds ?? [])].filter(Boolean))]
}

export function commissioningInstallerFields(ids: string[]) {
  const [technicianId = '', ...additionalInstallerIds] = [...new Set(ids.filter(Boolean))]
  return { technicianId, additionalInstallerIds }
}

export function commissioningScheduleError(planning: CommissioningPlanning, today: string, policy: { slots: string[]; workingDays: number[] }, complete = true) {
  const { scheduledDate, timeSlot, installerIds } = planning
  if (complete || scheduledDate) {
    const issue = scheduledDateError(scheduledDate, today)
    if (issue) return issue
    if (!policy.workingDays.includes(new Date(scheduledDate + 'T12:00:00Z').getUTCDay())) return 'Choisissez un jour de rendez-vous disponible pour ce shop.'
  }
  if ((complete || timeSlot) && !policy.slots.includes(timeSlot)) return 'Choisissez un créneau de rendez-vous proposé.'
  if (complete && !installerIds.length) return 'Affectez au moins un installateur pour planifier le passage.'
}

export function createCommissioningFromKit(sale: KitSale, records: CommissioningRecord[], options: CommissioningCreationOptions & { address: string; zone: string }): CommissioningRecord {
  if (sale.cancellation) throw new Error('Cet abonnement est annulé.')
  const existing = records.find(record => record.kitSubscription?.id === sale.id)
  if (existing) return existing
  const address = options.address.trim(), zone = options.zone.trim()
  if (!address || !zone) throw new Error('Renseignez l’adresse et la commune du site d’installation.')
  const { id, sku, kitName, quantity, sellerId } = sale
  return {
    ...newCommissioningRecord(records, options, `Dossier créé depuis l’abonnement ${kitSaleReference(id)}.`),
    quoteId: '', shopId: sale.shopId, assigneeId: sellerId, client: sale.customer, phone: sale.phone, address, zone,
    kit: `${quantity} × ${kitName}`, kitSubscription: { id, sku, kitName, quantity, sellerId },
  }
}

function newCommissioningRecord(records: CommissioningRecord[], options: CommissioningCreationOptions, sourceAction: string) {
  const number = Math.max(124, ...records.map(record => Number(record.id.split('-').pop())).filter(Number.isFinite)) + 1
  const year = new Date(options.at).getUTCFullYear()
  if (!Number.isFinite(year)) throw new Error('Date de création invalide.')
  const installers = commissioningInstallerFields(options.installerIds ?? [options.technicianId || ''])
  const scheduledDate = options.scheduledDate || '', timeSlot = options.timeSlot || ''
  const planned = Boolean(installers.technicianId && validDate(scheduledDate) && timeSlot)
  const status: CommissioningStatus = planned ? 'Planifiée' : 'À planifier'
  const workflow: CommissioningWorkflow = { version: 2, site: [], timeSlot, holdCategory: '', readings: null, finalConfirmed: false }
  return {
    id: `MES-${year}-${String(number).padStart(5, '0')}`, installationId: nextCommissioningInstallationId(records.map(record => record.installationId)),
    ...installers, scheduledDate, status, workflow, latitude: '', longitude: '', hasBox: options.hasBox, boxId: '',
    checks: [], note: '', holdReason: '', evidence: [],
    history: [{ at: options.at, author: options.author, action: sourceAction },
      ...(planned ? [{ at: options.at, author: options.author, action: 'Installation planifiée.' }] : [])],
  }
}

export function nextCommissioningInstallationId(ids: string[]) {
  const numbers = ids.filter(id => /^INS-\d+$/.test(id)).map(id => Number(id.slice(4))).filter(Number.isSafeInteger)
  return `INS-${String(Math.max(1224, ...numbers) + 1).padStart(5, '0')}`
}

/** Calendar used by this workspace, independent of the browser timezone. */
export function commissioningDate(at: string, timeZone = 'Africa/Kinshasa'): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(at))
}
export type CommissioningGraceDays = number | ((shopId?: string) => number)
/** Late is a calendar-derived state, never a manually persisted transition. */
export function commissioningStatus(record: Pick<CommissioningRecord, 'status' | 'scheduledDate' | 'shopId'>, today: string, graceDays: CommissioningGraceDays = 0): CommissioningStatus {
  if (record.status === 'Terminée') return 'Terminée'
  if (record.status === 'À planifier') return 'À planifier'
  const tolerance = typeof graceDays === 'number' ? graceDays : graceDays(record.shopId)
  return validDate(record.scheduledDate) && Date.parse(today) - Date.parse(record.scheduledDate) > tolerance * 86400000 ? 'En retard' : 'Planifiée'
}
function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}
export function commissioningDelayDays(record: Pick<CommissioningRecord, 'status' | 'scheduledDate'>, today: string) {
  return commissioningStatus(record, today) === 'En retard' ? Math.round((Date.parse(today) - Date.parse(record.scheduledDate)) / 86400000) : 0
}
/** Preserve legacy work, documents and provenance; only consolidate the old status vocabulary. */
export function normalizeCommissioningRecord(record: CommissioningRecord): CommissioningRecord & { workflow: CommissioningWorkflow } {
  const oldStatus = String(record.status)
  const status: CommissioningStatus = ['Validée', 'Terminée'].includes(oldStatus) ? 'Terminée' : oldStatus === 'À planifier' ? 'À planifier' : record.scheduledDate && record.technicianId ? 'Planifiée' : 'À planifier'
  const validation = status === 'Terminée' ? [...record.history].reverse().find(entry => /validée|terminée/i.test(entry.action)) : undefined
  const workflow: CommissioningWorkflow = record.workflow || { version: 2,
    site: commissioningSiteChecks.filter(item => item.id === 'arrival' ? ['En cours', 'Installée', 'Mise en service', 'Validée', 'Terminée'].includes(oldStatus) : item.id === 'report' ? record.checks.includes('record') : record.checks.includes('equipment')).map(item => item.id),
    timeSlot: '', holdCategory: record.holdReason ? 'Autre' : '', readings: null, finalConfirmed: status === 'Terminée', validatedAt: validation?.at, validatedBy: validation?.author }
  return { ...record, status, workflow }
}
export function nextCommissioningStatus(status: CommissioningStatus): CommissioningStatus | undefined {
  return status === 'À planifier' ? 'Planifiée' : status === 'Planifiée' || status === 'En retard' ? 'Terminée' : undefined
}
export function commissioningTransitionError(record: CommissioningRecord, target: CommissioningStatus, canValidate = true): string | undefined {
  if (record.status === 'Terminée') return 'Ce dossier est déjà terminé.'
  if (target !== 'Planifiée' && target !== 'Terminée') return 'Choisissez la planification ou la confirmation de fin.'
  if (target === 'Terminée' && record.status === 'À planifier') return 'Planifiez l’installation avant de la terminer.'
  if (!record.kit.trim()) return 'Renseignez le kit validé à installer.'
  if (!record.technicianId || !validDate(record.scheduledDate)) return 'Affectez un installateur et renseignez une date d’installation valide.'
  if (target === 'Planifiée' && !record.workflow?.timeSlot) return 'Choisissez un créneau pour planifier le passage.'
  if (target === 'Terminée') {
    if (!canValidate) return 'Votre profil ne permet pas de terminer une mise en service.'
    if (!record.workflow?.finalConfirmed) return 'Confirmez que l’installation est terminée et opérationnelle.'
    const handover = record.workflow.handover
    if (Object.values(handover ?? {}).some(result => result.outcome === 'failed')) return 'Corrigez les non-conformités avant de terminer la mise en service.'
    if (record.acceptedQuote?.technicalReview?.state === 'approved') {
      const incomplete = (Object.keys(handoverChecks) as HandoverCheck[]).find(key => {
        const result = handover?.[key]
        return !result?.details.trim() || (result.outcome !== 'passed' && (result.outcome !== 'na' || key === 'functional'))
      })
      if (incomplete) return 'Renseignez le résultat et le relevé de contrôle pour « ' + handoverChecks[incomplete] + ' ».'
    }
  }
}
/** Explicit plan or completion, preserving identity, the accepted quote and immutable history. */
export function advanceCommissioning(previous: CommissioningRecord, draft: CommissioningRecord, target: CommissioningStatus | undefined, at: string, author: string, canValidate = true): CommissioningRecord {
  const original = normalizeCommissioningRecord(previous)
  if (original.status === 'Terminée') throw new Error('Ce dossier est déjà terminé.')
  const current = normalizeCommissioningRecord({ ...draft, id: previous.id, installationId: previous.installationId, quoteId: previous.quoteId, acceptedQuote: previous.acceptedQuote, kitSubscription: previous.kitSubscription, status: original.status, history: previous.history })
  if (target === 'Planifiée' && current.scheduledDate < commissioningDate(at)) throw new Error('Choisissez une date aujourd’hui ou à venir pour replanifier.')
  if (target) { const error = commissioningTransitionError(current, target, canValidate); if (error) throw new Error(error) }
  const workflow = { ...current.workflow }
  if (workflow.handover) {
    workflow.handover = Object.fromEntries(Object.entries(workflow.handover).map(([key, result]) => {
      const prior = original.workflow.handover?.[key as HandoverCheck]
      const revised = prior?.outcome !== result.outcome || prior?.details !== result.details
      return [key, { outcome: result.outcome, details: result.details, at: revised ? at : prior?.at, author: revised ? author : prior?.author }]
    }))
  }
  if (target === 'Terminée') { workflow.validatedAt = at; workflow.validatedBy = author }
  return { ...current, workflow, status: target ?? original.status, history: [...previous.history, { at, author, action: target ? `Installation ${target === 'Terminée' ? 'terminée' : 'planifiée'}.` : 'Informations du dossier mises à jour.' }] }
}
