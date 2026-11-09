import type { ClientContactPlan } from '../../domain/client-contact'
import { browserStorage } from '../../shared/lib/browser-storage'

const key = 'djua-client-contact-plans-v1'
export const readClientContactPlan = (entityId: string) => browserStorage.get<Record<string, ClientContactPlan>>(key, {})[entityId]
export function saveClientContactPlan(entityId: string, plan: ClientContactPlan) {
  browserStorage.set(key, { ...browserStorage.get<Record<string, ClientContactPlan>>(key, {}), [entityId]: plan })
}
