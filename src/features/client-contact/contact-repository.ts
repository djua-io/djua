import type { ClientContactPlan } from '../../domain/client-contact'
import { workspaceStorage } from '../access/workspace'

const key = 'djua-client-contact-plans-v1'
export const readClientContactPlan = (entityId: string) => workspaceStorage.get<Record<string, ClientContactPlan>>(key, {})[entityId]
export function saveClientContactPlan(entityId: string, plan: ClientContactPlan) {
  workspaceStorage.set(key, { ...workspaceStorage.get<Record<string, ClientContactPlan>>(key, {}), [entityId]: plan })
}
