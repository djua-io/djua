import { normalizeCommissioningRecord, type CommissioningRecord } from '../../domain/commissioning'
import type { InterventionTicket } from '../../domain/interventions'
import { browserStorage } from '../../shared/lib/browser-storage'
import { demoCommissions, demoTickets } from './operations-data'
import { commissionedInstallation } from '../../domain/commissioned-installations'
import { readCommissionedInstallations, saveCommissionedInstallations } from '../installations'
import { withCommissioningQuote } from './commissioning-quote'

const commissioningKey = 'djua-commissioning-v1'
const interventionKey = 'djua-interventions-v1'
export const readCommissions = () => browserStorage.get<CommissioningRecord[]>(commissioningKey, demoCommissions()).map(withCommissioningQuote).map(normalizeCommissioningRecord)
const notify = () => { if(typeof window !== 'undefined') window.dispatchEvent(new Event('djua-operations-changed')) }
export const saveCommissions = (records: CommissioningRecord[]) => { browserStorage.set(commissioningKey, records); notify() }
export function publishValidatedCommissions(records: CommissioningRecord[]) {
  const registered = readCommissionedInstallations()
  const missing = records.filter(record => record.status === 'Terminée' && !registered.some(item => item.summary.id === record.installationId))
  if (missing.length) saveCommissionedInstallations([...registered, ...missing.map(commissionedInstallation)])
}
export function saveCommissioningUpdate(records: CommissioningRecord[], next: CommissioningRecord) {
  const updated = records.map(record => record.id === next.id ? next : record)
  const previousPark = readCommissionedInstallations()
  if (next.status === 'Terminée') saveCommissionedInstallations([...previousPark.filter(item => item.summary.id !== next.installationId), commissionedInstallation(next)])
  try { saveCommissions(updated) }
  catch (error) { if (next.status === 'Terminée') saveCommissionedInstallations(previousPark); throw error }
  return updated
}
export const readTickets = () => browserStorage.get<InterventionTicket[]>(interventionKey, demoTickets())
export const saveTickets = (tickets: InterventionTicket[]) => { browserStorage.set(interventionKey,tickets); notify() }
