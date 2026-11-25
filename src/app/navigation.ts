import * as I from 'lucide-react'
import type { IdentityRole } from '../domain/identity-access'

export const names = { 'Tableau de bord': I.LayoutDashboard, Clients: I.UsersRound, Devis: I.Calculator, 'Mise en service': I.ClipboardCheck, 'Parc solaire': I.SolarPanel, Interventions: I.Wrench, Catalogue: I.Lightbulb, Rapports: I.Image, Paramètres: I.Settings }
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
export const workspaceNavigation: Record<WorkspaceProfileId, WorkspaceNavigationItem[]> = {
  admin: [{ label: 'Rapports', to: '/rapports' }, { label: 'Devis', to: '/devis' }, ...operationsNavigation, { label: 'Catalogue', to: '/produits' }, { label: 'Paramètres', to: '/parametres' }],
  'shop-admin': [{ label: 'Tableau de bord', to: '/dashboard' }, { label: 'Devis', to: '/devis' }, ...operationsNavigation, { label: 'Catalogue', to: '/produits' }, { label: 'Rapports', to: '/rapports' }, { label: 'Paramètres', to: '/parametres' }],
  sales: [{ label: 'Tableau de bord', to: '/dashboard' }, { label: 'Devis', to: '/devis' }, ...operationsNavigation, { label: 'Rapports', to: '/rapports' }],
  technician: [{ label: 'Tableau de bord', to: '/dashboard' }, ...operationsNavigation, { label: 'Rapports', to: '/rapports' }],
}
export const profileHome = (profileId: WorkspaceProfileId) => profileId === 'admin' ? '/rapports' : '/dashboard'
export const canCreateQuotes = (profileId: WorkspaceProfileId) => profileId === 'sales' || profileId === 'shop-admin'
export function profileCanAccessPath(profileId: WorkspaceProfileId, pathname: string) {
  if (profileId === 'admin' && (pathname === '/' || pathname.startsWith('/dashboard'))) return false
  if (profileId === 'technician' && ((pathname === '/dimensionnements' || pathname.startsWith('/dimensionnements/')) || /^\/devis\/[^/]+\/(?:edit|preview|share)$/.test(pathname))) return false
  if ((profileId === 'sales' || profileId === 'technician') && (pathname.startsWith('/produits'))) return false
  return true
}

const settingsNavigation: WorkspaceNavigationItem = { label: 'Paramètres', to: '/parametres' }
export function signedInNavigation(role: IdentityRole): WorkspaceNavigationItem[] {
  if (role === 'platform-admin') return [settingsNavigation]
  if (role === 'admin') return [{ label: 'Tableau de bord', to: '/dashboard' }, ...workspaceNavigation.admin]
  if (role === 'shop-admin') return workspaceNavigation[role]
  if (role === 'technician') return [workspaceNavigation.technician[0], { label: 'Devis', to: '/devis' }, ...workspaceNavigation.technician.slice(1), settingsNavigation]
  return [...workspaceNavigation[role], settingsNavigation]
}

export function signedInCanAccessPath(role: IdentityRole, pathname: string) {
  if (role === 'platform-admin') return pathname === '/parametres'
  return role === 'admin' || profileCanAccessPath(role, pathname)
}
