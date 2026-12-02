import { identityName, visibleShops, type IdentityUser } from '../../domain/identity-access'
import { canViewOwnedRecord, demoOrganizationId, workspaceShopId } from '../../domain/workspace-access'
import { browserStorage } from '../../shared/lib/browser-storage'
import { currentUser, isExploringDemo, readAccess } from './access-repository'

export { isExploringDemo } from './access-repository'
export const workspaceActor = currentUser
export const isDemoWorkspace = (actor = workspaceActor()) => !actor || actor.organizationId === demoOrganizationId
export const workspaceOrganization = (actor = workspaceActor()) => actor?.organizationId ? readAccess().organizations.find(org => org.id === actor.organizationId) : undefined
export const workspaceName = () => workspaceOrganization()?.name
export const workspacePersonName = () => { const actor = workspaceActor(); return actor ? identityName(actor) : 'Chris M.' }
export const workspaceShops = (actor = workspaceActor(), includeInactive = false) => actor?.organizationId ? visibleShops(actor, readAccess()).filter(shop => includeInactive || shop.active) : []
export const workspaceMembers = () => { const actor = workspaceActor(); return actor?.organizationId ? readAccess().users.filter(user => user.organizationId === actor.organizationId) : [] }

export function organizationStorageKey(organizationId: string, key: string) {
  return organizationId === demoOrganizationId ? key : `djua-org:${organizationId}:${key}`
}

const userShopKey = (actor: IdentityUser) => `djua-shop:${actor.id}`
export function selectedWorkspaceShop(actor = workspaceActor()) {
  if (!actor?.organizationId) return undefined
  const shops = workspaceShops(actor)
  const selected = sessionStorage.getItem(userShopKey(actor))
  return shops.find(shop => shop.id === selected) || shops[0]
}

export function selectWorkspaceShop(actor: IdentityUser, shopId: string) {
  if (!workspaceShops(actor).some(shop => shop.id === shopId)) return
  sessionStorage.setItem(userShopKey(actor), shopId)
  window.dispatchEvent(new Event('djua-access-changed'))
}

function organizationKey(key: string) {
  const actor = workspaceActor()
  return actor ? organizationStorageKey(actor.organizationId || 'platform', key) : key
}

function draftKey(key: string) {
  const actor = workspaceActor()
  return actor ? organizationKey(`${actor.id}:${selectedWorkspaceShop(actor)?.id || 'unassigned'}:${key}`) : key
}

export const workspaceStorage = {
  get<T>(key: string, fallback: T) { return browserStorage.get(organizationKey(key), fallback) },
  set(key: string, value: unknown) { browserStorage.set(organizationKey(key), value) },
}

export const sizingDraftStorage = {
  get<T>(key: string, fallback: T) {
    const actor = workspaceActor()
    const originalDemo = actor?.id === 'sales' && isExploringDemo() && selectedWorkspaceShop(actor)?.id === 'demo-gombe'
    if (!originalDemo || key === 'djua-quote') return browserStorage.get(draftKey(key), fallback)
    const existing = browserStorage.get<T | undefined>(draftKey(key), undefined)
    return existing === undefined ? browserStorage.get(key, fallback) : existing
  },
  set(key: string, value: unknown) { browserStorage.set(draftKey(key), value) },
}

export function canReadWorkspaceRecord(shopId: string | undefined, ownerId = '') {
  const actor = workspaceActor()
  return !actor || canViewOwnedRecord(actor, workspaceShopId(shopId), ownerId)
}
