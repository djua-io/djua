import type { CommissioningRecord, CommissioningReadings } from './commissioning'
import type { InstallationSummary } from './installations'

export type CommissionedInstallation = { summary: InstallationSummary; commissioningId: string; quoteId: string; kit: string; hasBox: boolean; boxId: string; latitude: string; longitude: string; validatedAt: string; readings: CommissioningReadings | null }
export function commissionedInstallation(record: CommissioningRecord): CommissionedInstallation {
  if (record.status !== 'Validée') throw new Error('Seule une mise en service validée peut être ajoutée au parc.')
  return { summary: { id: record.installationId, client: record.client, phone: record.phone, address: record.address, site: 'Installation mise en service', location: record.zone, production: 'Apprentissage', consumption: 'Apprentissage', boxPosition: 'Référence enregistrée', positionNeedsCheck: false, boxIntegrity: 'Contrôlée à la mise en service', integrityNeedsCheck: false, global: 'Apprentissage', last: 'Flux de monitoring non connecté', lastDataAgeMinutes: 1441, status: 'watch' },
    commissioningId: record.id, quoteId: record.quoteId, kit: record.kit, hasBox: record.hasBox, boxId: record.boxId, latitude: record.latitude, longitude: record.longitude, validatedAt: record.workflow?.validatedAt || '', readings: record.workflow?.readings || null }
}
