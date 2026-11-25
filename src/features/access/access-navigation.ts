import type { IdentityRole } from '../../domain/identity-access'

export const accessSections = ['organizations', 'shops', 'access', 'assignments', 'account'] as const
export type AccessSection = typeof accessSections[number]

export function defaultAccessSection(role: IdentityRole): AccessSection {
  if (role === 'platform-admin') return 'organizations'
  if (role === 'admin' || role === 'shop-admin') return 'shops'
  return 'assignments'
}

export const accessHome = (role: IdentityRole) => '/parametres?section=' + defaultAccessSection(role)
export const signedInHome = (role: IdentityRole) => role === 'platform-admin' ? accessHome(role) : '/dashboard'

export const legacyAccessSections = new Map<string, AccessSection>([
  ['/acces/organisations', 'organizations'],
  ['/acces/shops', 'shops'],
  ['/acces/utilisateurs', 'access'],
  ['/acces/affectations', 'assignments'],
  ['/acces/compte', 'account'],
])
