import type { IdentityRole } from '../../domain/identity-access'

export const accessSections = ['organizations', 'shops', 'access', 'assignments', 'account'] as const
export type AccessSection = typeof accessSections[number]
export const shopUsersPath = '/utilisateurs'
export const userCreationPath = '/utilisateurs/nouveau'
export const organizationCreationPath = '/organisations/nouvelle'
export const shopCreationPath = '/shops/nouveau'

export function defaultSettingsSection(role: IdentityRole): AccessSection | 'organization' {
  if (role === 'platform-admin') return 'organizations'
  if (role === 'admin') return 'organization'
  if (role === 'shop-admin') return 'shops'
  return 'assignments'
}

export const accessHome = (role: IdentityRole) => '/parametres?section=' + defaultSettingsSection(role)
export function signedInHome(role: IdentityRole) {
  if (role === 'platform-admin') return accessHome(role)
  return role === 'admin' ? '/rapports' : '/dashboard'
}

export const legacyAccessSections = new Map<string, AccessSection>([
  ['/acces/organisations', 'organizations'],
  ['/acces/shops', 'shops'],
  ['/acces/utilisateurs', 'access'],
  ['/acces/affectations', 'assignments'],
  ['/acces/compte', 'account'],
])
