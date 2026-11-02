import { validCoordinates, type OperationEvidence, type OperationsHistoryEntry } from './field-operations'

export const commissioningStatuses = ['À planifier', 'Planifiée', 'En cours', 'En attente', 'Installée', 'Mise en service', 'Validée'] as const
export type CommissioningStatus = typeof commissioningStatuses[number]
export const commissioningPreparationChecks = [
  { id: 'material', label: 'Matériel réservé et disponible' },
  { id: 'customer', label: 'Disponibilité du client confirmée' },
  { id: 'access', label: 'Accès au site et consignes confirmés' },
] as const
export const commissioningSiteChecks = [
  { id: 'arrival', label: 'Arrivée sur site et contrôle d’accès' },
  { id: 'panels', label: 'Panneaux solaires installés' },
  { id: 'battery', label: 'Batterie installée' },
  { id: 'inverter', label: 'Onduleur raccordé' },
  { id: 'connections', label: 'Connexions électriques vérifiées' },
  { id: 'report', label: 'Compte rendu de pose complété' },
] as const
export type CommissioningReadings = { source: 'manual' | 'demo'; production: string; battery: string; consumption: string; observedAt: string; communicationConfirmed: boolean; gpsConfirmed: boolean }
export type CommissioningWorkflow = {
  version: 2; preparation: string[]; site: string[]; timeSlot: string; holdCategory: string
  resumeStatus?: Exclude<CommissioningStatus, 'En attente' | 'Validée'>
  readings: CommissioningReadings | null; finalConfirmed: boolean; validatedAt?: string; validatedBy?: string
}
export const commissioningChecks = [
  { id: 'equipment', label: 'Équipements installés et contrôlés' },
  { id: 'tests', label: 'Tests de fonctionnement réalisés' },
  { id: 'handover', label: 'Prise en main effectuée avec le client' },
  { id: 'record', label: 'Dossier et relevés de contrôle complétés' },
] as const
export type CommissioningRecord = {
  id: string; installationId: string; quoteId: string; client: string; phone: string; address: string; zone: string; kit: string
  status: CommissioningStatus; technicianId: string; scheduledDate: string; latitude: string; longitude: string
  hasBox: boolean; boxId: string; checks: string[]; note: string; holdReason: string; evidence: OperationEvidence[]; history: OperationsHistoryEntry[]
  workflow?: CommissioningWorkflow
}

export function normalizeCommissioningRecord(record: CommissioningRecord): CommissioningRecord & { workflow: CommissioningWorkflow } {
  if (record.workflow) return { ...record, workflow: record.workflow }
  const progressed = ['En cours', 'Installée', 'Mise en service', 'Validée'].includes(record.status)
  const validation = record.status === 'Validée' ? [...record.history].reverse().find(entry => /validée/i.test(entry.action)) : undefined
  return { ...record, workflow: { version: 2, preparation: progressed ? commissioningPreparationChecks.map(item => item.id) : [],
    site: commissioningSiteChecks.filter(item => item.id === 'arrival' ? progressed : item.id === 'report' ? record.checks.includes('record') : record.checks.includes('equipment')).map(item => item.id),
    timeSlot: '', holdCategory: record.holdReason ? 'Autre' : '', resumeStatus: record.status === 'En attente' ? 'En cours' : undefined,
    readings: null, finalConfirmed: record.status === 'Validée', validatedAt: validation?.at, validatedBy: validation?.author } }
}
export function nextCommissioningStatus(status: CommissioningStatus, resumeStatus?: CommissioningWorkflow['resumeStatus']): CommissioningStatus | undefined {
  if (status === 'En attente' && resumeStatus) return resumeStatus
  return ({ 'À planifier': 'Planifiée', 'Planifiée': 'En cours', 'En cours': 'Installée', 'En attente': 'En cours', 'Installée': 'Mise en service', 'Mise en service': 'Validée' } as Partial<Record<CommissioningStatus, CommissioningStatus>>)[status]
}

export function commissioningTransitionError(record: CommissioningRecord, target: CommissioningStatus, canValidate = true): string | undefined {
  if (record.status === 'Validée') return 'Ce dossier a déjà été validé.'
  if (target === 'En attente') return record.holdReason.trim() ? undefined : 'Précisez le motif de mise en attente.'
  if (nextCommissioningStatus(record.status, record.workflow?.resumeStatus) !== target && !(record.status === 'En attente' && target === 'Planifiée')) return 'Respectez les étapes de mise en service.'
  if (!record.kit.trim()) return 'Renseignez le kit validé à installer.'
  if (target === 'À planifier') return
  if (!record.technicianId || !record.scheduledDate) return 'Affectez un installateur et renseignez une date d’installation.'
  if (target === 'En cours' && record.workflow && !commissioningPreparationChecks.every(check => record.workflow!.preparation.includes(check.id))) return 'Confirmez le matériel, la disponibilité du client et l’accès au site.'
  if (target === 'Installée' && record.workflow && !commissioningSiteChecks.every(check => record.workflow!.site.includes(check.id))) return 'Complétez les six étapes de pose avant de confirmer l’installation.'
  if (target === 'Installée' && record.workflow && !record.note.trim()) return 'Ajoutez le compte rendu de pose avant de confirmer l’installation.'
  if (target === 'Installée' && !record.checks.includes('equipment')) return 'Confirmez le contrôle des équipements installés.'
  if (target === 'Mise en service' || target === 'Validée') {
    if (!commissioningChecks.every(check => record.checks.includes(check.id))) return 'Complétez les quatre contrôles de mise en service.'
    if (!validCoordinates(record.latitude, record.longitude)) return 'Renseignez des coordonnées GPS valides.'
    if (record.hasBox && !record.boxId.trim()) return 'Renseignez l’identifiant de la box associée.'
  }
  if (target === 'Validée') {
    if (!canValidate) return 'La validation finale doit être confirmée par un responsable de shop ou un administrateur.'
    if (record.workflow) {
      if (!record.workflow.finalConfirmed) return 'Confirmez la vérification finale du responsable.'
      const readings = record.workflow.readings
      if (record.hasBox && (!readings || !readings.communicationConfirmed || !readings.gpsConfirmed)) return 'Confirmez la réception des données et la position GPS de la box.'
      if (readings && (![readings.production, readings.battery, readings.consumption].every(value => value.trim() && Number.isFinite(Number(value)) && Number(value) >= 0) || Number(readings.battery) <= 0 || !readings.observedAt || !Number.isFinite(Date.parse(readings.observedAt)))) return 'Renseignez des relevés valides et leur date d’observation.'
    }
  }
}

/** One explicit transition, with immutable history and a resumable hold. */
export function advanceCommissioning(previous: CommissioningRecord, draft: CommissioningRecord, target: CommissioningStatus | undefined, at: string, author: string, canValidate = true): CommissioningRecord {
  if (previous.status === 'Validée') throw new Error('Ce dossier a déjà été validé.')
  const current = normalizeCommissioningRecord({ ...draft, id: previous.id, installationId: previous.installationId, quoteId: previous.quoteId, status: previous.status, history: previous.history })
  if (target) { const error = commissioningTransitionError(current, target, canValidate); if (error) throw new Error(error) }
  const workflow = { ...current.workflow }
  if (target === 'En attente' && previous.status !== 'En attente') workflow.resumeStatus = previous.status
  if (target === 'Validée') { workflow.validatedAt = at; workflow.validatedBy = author }
  return { ...current, workflow, status: target ?? previous.status, history: [...previous.history, { at, author, action: target ? `Étape validée : ${target}.${target === 'En attente' ? ' Motif : ' + current.holdReason : ''}` : 'Informations du dossier mises à jour.' }] }
}
