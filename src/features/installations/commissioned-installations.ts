import type { CommissionedInstallation } from '../../domain/commissioned-installations'
import { canViewShop, demoOrganizationId, demoRecordShop, workspaceManager, workspaceShopId } from '../../domain/workspace-access'
import { browserStorage } from '../../shared/lib/browser-storage'
import { isDemoWorkspace, organizationStorageKey, workspaceActor, workspaceShops } from '../access/workspace'
import { readAssignedInstallationIds } from '../operations/data'
import { installationRecords } from './installation-records'
import { demoBoxId, demoTelemetry } from '../../domain/demo-telemetry'

export const demoInstallation: CommissionedInstallation = {
  summary: demoTelemetry(null, 0).summary, shopId: 'demo-gombe', boxId: demoBoxId, hasBox: true,
  commissioningId: '', quoteId: '', kit: '', latitude: '', longitude: '', validatedAt: '', readings: null,
}

const key = 'djua-commissioned-installations-v1'
const organization = () => workspaceActor()?.organizationId || demoOrganizationId
export const readCommissionedInstallations = (organizationId = organization()) => browserStorage.get<CommissionedInstallation[]>(organizationStorageKey(organizationId, key), [])
export const saveCommissionedInstallations = (records: CommissionedInstallation[]) => browserStorage.set(organizationStorageKey(organization(), key), records)

export function installationShop(id: string, organizationId = organization()) {
  if (organizationId === demoOrganizationId && id === demoBoxId) return demoInstallation.shopId!
  const record = readCommissionedInstallations(organizationId).find(item => item.summary.id === id)
  return workspaceShopId(record?.shopId) || (organizationId === demoOrganizationId ? demoRecordShop(id) || demoRecordShop(record?.quoteId || '') : '')
}

function hasInstallationAccess(id: string, owned: Set<string>) {
  const actor = workspaceActor()
  if (!actor) return true
  if (!canViewShop(actor, installationShop(id))) return false
  if (actor.role === 'admin' || actor.role === 'shop-admin' || owned.has(id)) return true
  return actor.role === 'sales' && (readCommissionedInstallations().some(item => item.summary.id === id && item.ownerId === actor.id) || (isDemoWorkspace() && installationShop(id) === 'demo-gombe' && actor.id === 'sales'))
}

export function findCommissionedInstallation(id: string) {
  if (!readInstallationRecords().some(record => record.id === id)) return undefined
  if (isDemoWorkspace() && id === demoBoxId) return demoInstallation
  return readCommissionedInstallations().find(record => record.summary.id === id)
}

export function readInstallationRecords() {
  const fixtures = isDemoWorkspace() ? [demoInstallation.summary, ...installationRecords] : []
  const saved = readCommissionedInstallations().map(record => ({ ...record.summary, addedAt: record.summary.addedAt || record.validatedAt || undefined })).filter(record => !fixtures.some(existing => existing.id === record.id))
  const assigned = workspaceActor() ? readAssignedInstallationIds() : new Set<string>()
  return [...saved, ...fixtures].filter(record => hasInstallationAccess(record.id, assigned))
}

export function addInstallation({ client, site, location, shopId }: { client: string; site: string; location: string; shopId: string }) {
  const actor = workspaceActor(), shop = workspaceShops(actor).find(item => item.id === shopId)
  if (!workspaceManager(actor) || (actor && !shop)) throw new Error('Sélectionnez un shop autorisé pour ajouter cette installation.')
  const existing = readCommissionedInstallations()
  const id = `INS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
  const record: CommissionedInstallation = {
    summary: { id, addedAt: new Date().toISOString(), client: client.trim(), site, location: location.trim(), address: location.trim(), production: 'Données indisponibles', consumption: 'Données indisponibles', boxPosition: 'Position indisponible', positionNeedsCheck: false, boxIntegrity: 'Données indisponibles', integrityNeedsCheck: false, global: 'Sans données', last: 'Aucune donnée reçue', lastDataAgeMinutes: 1441, status: 'watch' },
    commissioningId: '', quoteId: '', shopId: shop?.id, ownerId: actor?.id, kit: '', hasBox: false, boxId: '', latitude: '', longitude: '', validatedAt: '', readings: null,
  }
  saveCommissionedInstallations([record, ...existing])
  return record.summary
}
