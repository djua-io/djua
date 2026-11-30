import * as I from 'lucide-react'
import type { IdentityRole } from '../domain/identity-access'
import { canOpenKits } from '../domain/kits'
import { organizationCreationPath, shopUsersPath, userCreationPath } from '../features/access/access-navigation'

export const names = { 'Tableau de bord': I.LayoutDashboard, Clients: I.UsersRound, Devis: I.Calculator, 'Mise en service': I.ClipboardCheck, 'Parc solaire': I.SolarPanel, Interventions: I.Wrench, Catalogue: I.Lightbulb, Kits: I.Package, Rapports: I.Image, Shops: I.Store, Agents: I.IdCard, Paramètres: I.Settings }
export const workspaceProfiles = [
  { id: 'admin', label: 'Administrateur', description: 'Accès complet à l’organisation', icon: I.ShieldCheck },
  { id: 'shop-admin', label: 'Responsable de shop', description: 'Gestion du shop et de son équipe', icon: I.Store },
  { id: 'sales', label: 'Commercial', description: 'Création et suivi des devis', icon: I.UserRound },
  { id: 'technician', label: 'Technicien', description: 'Accès au parc et aux installations', icon: I.Wrench },
] as const
export type WorkspaceProfileId = typeof workspaceProfiles[number]['id']
type WorkspaceNavigationItem = { label: keyof typeof names; to: string }
const operationsNavigation: WorkspaceNavigationItem[] = [
  { label: 'Mise en service', to: '/mise-en-service' },
  { label: 'Parc solaire', to: '/installations' },
  { label: 'Interventions', to: '/interventions' },
]
const kitsNavigation: WorkspaceNavigationItem = { label: 'Kits', to: '/kits' }
export const workspaceNavigation: Record<WorkspaceProfileId, WorkspaceNavigationItem[]> = {
  admin: [{ label: 'Rapports', to: '/rapports' }, { label: 'Devis', to: '/devis' }, ...operationsNavigation, { label: 'Catalogue', to: '/produits' }, kitsNavigation, { label: 'Shops', to: '/shops' }, { label: 'Paramètres', to: '/parametres' }],
  'shop-admin': [{ label: 'Tableau de bord', to: '/dashboard' }, { label: 'Devis', to: '/devis' }, kitsNavigation, ...operationsNavigation, { label: 'Rapports', to: '/rapports' }, { label: 'Agents', to: shopUsersPath }, { label: 'Paramètres', to: '/parametres' }],
  sales: [{ label: 'Tableau de bord', to: '/dashboard' }, { label: 'Devis', to: '/devis' }, kitsNavigation, ...operationsNavigation, { label: 'Rapports', to: '/rapports' }],
  technician: [{ label: 'Tableau de bord', to: '/dashboard' }, ...operationsNavigation, { label: 'Rapports', to: '/rapports' }],
}
export const canCreateQuotes = (profileId: WorkspaceProfileId) => profileId === 'sales' || profileId === 'shop-admin'
export function profileCanAccessPath(profileId: WorkspaceProfileId, pathname: string) {
  if (profileId === 'admin' && (pathname === '/' || pathname === '/dashboard' || pathname.startsWith('/dashboard/'))) return false
  if (pathname === '/shops' || pathname.startsWith('/shops/')) return profileId === 'admin'
  if (pathname === userCreationPath) return profileId === 'admin' || profileId === 'shop-admin'
  if (pathname === organizationCreationPath) return false
  if (pathname === shopUsersPath || pathname.startsWith(shopUsersPath + '/')) return profileId === 'shop-admin' && pathname === shopUsersPath
  if (profileId === 'technician' && ((pathname === '/dimensionnements' || pathname.startsWith('/dimensionnements/')) || /^\/devis\/[^/]+\/(?:edit|preview|share)$/.test(pathname))) return false
  if (pathname === '/produits' || pathname.startsWith('/produits/')) return profileId === 'admin'
  if (pathname === '/kits/nouveau') return profileId === 'admin'
  if (pathname === '/kits' || pathname.startsWith('/kits/')) return /^\/kits(?:\/[^/]+)?$/.test(pathname) && canOpenKits(profileId)
  return true
}

const settingsNavigation: WorkspaceNavigationItem = { label: 'Paramètres', to: '/parametres' }
export function signedInNavigation(role: IdentityRole): WorkspaceNavigationItem[] {
  if (role === 'platform-admin') return [settingsNavigation]
  if (role === 'admin' || role === 'shop-admin') return workspaceNavigation[role]
  if (role === 'technician') return [workspaceNavigation.technician[0], { label: 'Devis', to: '/devis' }, ...workspaceNavigation.technician.slice(1), settingsNavigation]
  return [...workspaceNavigation[role], settingsNavigation]
}

const navigationGroups: { label: string; items: WorkspaceNavigationItem['label'][] }[] = [
  { label: 'Pilotage', items: ['Tableau de bord', 'Rapports'] },
  { label: 'Ventes', items: ['Clients', 'Devis', 'Catalogue', 'Kits'] },
  { label: 'Opérations terrain', items: ['Mise en service', 'Parc solaire', 'Interventions'] },
  { label: 'Administration', items: ['Shops', 'Agents', 'Paramètres'] },
]

export function signedInNavigationGroups(role: IdentityRole) {
  const navigation = signedInNavigation(role)
  return navigationGroups.map(({ label, items }) => ({
    label,
    links: navigation.filter(item => items.includes(item.label)),
  })).filter(group => group.links.length > 0)
}

export function signedInCanAccessPath(role: IdentityRole, pathname: string) {
  if (role === 'platform-admin') return ['/parametres', organizationCreationPath, userCreationPath].includes(pathname)
  return profileCanAccessPath(role, pathname)
}
