import type { IdentityUser } from './identity-access'

export const demoOrganizationId = 'orange-demo'

export function workspaceShopId(id: string | undefined) {
  if (id === 'shop-gombe' || id === 'shop-limete' || id === 'shop-matete') return id.replace('shop-', 'demo-')
  return id || ''
}

export function canViewShop(actor: IdentityUser, shopId: string) {
  return Boolean(actor.organizationId && (actor.role === 'admin' || actor.shopIds.includes(shopId)))
}

export function canViewOwnedRecord(actor: IdentityUser, shopId: string, ownerId: string) {
  return canViewShop(actor, shopId) && (actor.role === 'admin' || actor.role === 'shop-admin' || actor.id === ownerId)
}

export const workspaceManager = (actor: IdentityUser | null) => !actor || actor.role === 'admin' || actor.role === 'shop-admin'

// Existing Orange demo records retain their IDs. Ownership comes from the
// shop directory and demo assignments, independent of the customer's address.
export function demoRecordShop(id: string) {
  if (['OE-2026-00852', 'OE-2026-00838', 'OE-2026-01122', 'OE-2026-01121', 'INS-00912', 'INS-01222', 'INS-01221', 'MES-2026-00122', 'MES-2026-00121'].includes(id)) return 'demo-limete'
  if (['OE-2026-00833', 'OE-2026-00824', 'OE-2026-01119', 'OE-2026-01118', 'INS-01024', 'INS-01219', 'INS-01218', 'MES-2026-00119', 'MES-2026-00118'].includes(id)) return 'demo-matete'
  if (['OE-2026-00847', 'OE-2026-00851', 'OE-2026-00839', 'OE-2026-01124', 'OE-2026-01123', 'OE-2026-01120', 'INS-00482', 'INS-00841', 'INS-01108', 'INS-01224', 'INS-01223', 'INS-01220', 'MES-2026-00124', 'MES-2026-00123', 'MES-2026-00120'].includes(id)) return 'demo-gombe'
  return ''
}

export function demoTechnicianIdentity(id: string) {
  return id === 'TECH-01' ? 'tech' : id
}
