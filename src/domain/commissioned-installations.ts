import type { CommissioningRecord, CommissioningReadings } from './commissioning'
import type { InstallationSummary } from './installations'

export type CommissionedInstallation = { summary: InstallationSummary; commissioningId: string; quoteId: string; shopId?: string; ownerId?: string; kit: string; hasBox: boolean; boxId: string; latitude: string; longitude: string; validatedAt: string; readings: CommissioningReadings | null }
export function commissionedInstallation(record: CommissioningRecord): CommissionedInstallation {
  if (record.status !== 'Terminée') throw new Error('Seule une mise en service terminée peut être ajoutée au parc.')
  return { summary: { id: record.installationId, client: record.client, phone: record.phone, address: record.address, site: 'Installation mise en service', location: record.zone, production: 'Apprentissage', consumption: 'Apprentissage', boxPosition: record.latitude && record.longitude ? 'Référence enregistrée' : 'Position indisponible', positionNeedsCheck: false, boxIntegrity: record.checks.includes('equipment') ? 'Contrôlée à la mise en service' : 'Données indisponibles', integrityNeedsCheck: false, global: 'Apprentissage', last: 'Flux de monitoring non connecté', lastDataAgeMinutes: 1441, status: 'watch' },
    commissioningId: record.id, quoteId: record.quoteId, shopId: record.shopId, ownerId: record.kitSubscription?.sellerId || record.acceptedQuote?.salesRepresentativeId, kit: record.kit, hasBox: record.hasBox, boxId: record.boxId, latitude: record.latitude, longitude: record.longitude, validatedAt: record.workflow?.validatedAt || '', readings: record.workflow?.readings || null }
}
