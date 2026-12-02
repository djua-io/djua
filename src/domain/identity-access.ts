/** Identity contracts and access rules. The server must enforce the same boundaries. */
import type { RegisteredOrganizationProfile } from './organization-registration'

export const identityRoles = ['platform-admin', 'admin', 'shop-admin', 'sales', 'technician'] as const
export type IdentityRole = typeof identityRoles[number]
export const identityRoleLabels: Record<IdentityRole, string> = { 'platform-admin': 'Équipe Djúa', admin: 'Administrateur d’organisation', 'shop-admin': 'Administrateur de shop', sales: 'Commercial', technician: 'Technicien' }
export type IdentityNames = { nom: string; postnom: string; prenom: string }
export type IdentityUser = IdentityNames & { id: string; organizationId: string | null; role: IdentityRole; email: string; phone: string; shopIds: string[]; status: 'invited' | 'active' | 'suspended'; mustChangePassword: boolean; credentialVersion: number }
export type IdentityOrganization = { id: string; name: string; active: boolean; createdAt: string; profile?: RegisteredOrganizationProfile }
export type IdentityShop = { id: string; organizationId: string; name: string; city: string; commune: string; address?: string; phone?: string; code?: string; province?: string; email?: string; hours?: string; active: boolean }
export type ShopProfile = Required<Pick<IdentityShop, 'name' | 'city' | 'commune' | 'province' | 'address' | 'phone' | 'email' | 'hours'>>

export function shopProfile({ name, city, commune, province, address, phone, email, hours }: Pick<IdentityShop, keyof ShopProfile>): ShopProfile {
 return { name, city, commune, province: province ?? '', address: address ?? '', phone: phone ?? '', email: email ?? '', hours: hours ?? '' }
}
export type IdentityWork = { id: string; organizationId: string; shopId: string; kind: 'commissioning' | 'intervention'; client: string; subject: string; status: string; assigneeId: string; installerId?: string; installerIds?: string[]; completed: boolean }
export const workAssignedTo = (work: IdentityWork, userId: string) => work.assigneeId === userId || work.installerId === userId || Boolean(work.installerIds?.includes(userId))
export type AccessDirectory = { organizations: IdentityOrganization[]; shops: IdentityShop[]; users: IdentityUser[]; work: IdentityWork[] }
export type UserDraft = IdentityNames & { email: string; phone: string; role: IdentityRole; shopIds: string[] }
export const identityName = (user: IdentityNames) => [user.prenom, user.nom, user.postnom].filter(Boolean).join(' ')
export function normalizeLogin(value: string) { return value.includes('@') ? value.trim().toLowerCase() : value.replace(/[\s().-]/g, '').replace(/^00/, '+') }
export function contactError(email: string, phone: string) {
 if (!email.trim() && !phone.trim()) return 'Renseignez une adresse e-mail ou un numéro WhatsApp.'
 if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Vérifiez l’adresse e-mail.'
 if (phone.trim() && !/^\+[1-9]\d{7,14}$/.test(normalizeLogin(phone))) return 'Utilisez le format international pour WhatsApp, par exemple +243810002400.'
}
export function visibleUsers(actor: IdentityUser, data: AccessDirectory) {
 return data.users.filter(user => actor.role === 'platform-admin' ? user.role !== 'platform-admin' : user.organizationId === actor.organizationId && (actor.role === 'admin' || user.id === actor.id || actor.role === 'shop-admin' && user.role !== 'admin' && user.shopIds.some(id => actor.shopIds.includes(id))))
}
export function visibleShops(actor: IdentityUser, data: AccessDirectory) { return data.shops.filter(shop => actor.role === 'platform-admin' || shop.organizationId === actor.organizationId && (actor.role === 'admin' || actor.shopIds.includes(shop.id))) }
export function visibleWork(actor: IdentityUser, data: AccessDirectory) { return data.work.filter(work => work.organizationId === actor.organizationId && (actor.role === 'admin' || actor.shopIds.includes(work.shopId) && (actor.role === 'shop-admin' || workAssignedTo(work, actor.id)))) }
export const canManageUsers = (actor: IdentityUser) => ['platform-admin', 'admin', 'shop-admin'].includes(actor.role)
export const creatableRoles = (actor: IdentityUser): IdentityRole[] => actor.role === 'platform-admin' ? ['admin', 'shop-admin', 'sales', 'technician'] : actor.role === 'admin' ? ['shop-admin', 'sales', 'technician'] : actor.role === 'shop-admin' ? ['sales', 'technician'] : []
export function userCreationError(actor: IdentityUser, organizationId: string, draft: UserDraft, data: AccessDirectory) {
 if (!canManageUsers(actor) || !creatableRoles(actor).includes(draft.role)) return 'Vous ne pouvez pas créer ce rôle.'
 if (actor.role !== 'platform-admin' && actor.organizationId !== organizationId) return 'Organisation inaccessible.'
 if (!data.organizations.some(org => org.id === organizationId && org.active)) return 'Organisation inactive ou introuvable.'
 if (!draft.nom.trim() || !draft.prenom.trim()) return 'Renseignez le nom et le prénom.'
 const issue = contactError(draft.email, draft.phone); if (issue) return issue
 if (data.users.some(user => draft.email.trim() && normalizeLogin(user.email) === normalizeLogin(draft.email) || draft.phone.trim() && normalizeLogin(user.phone) === normalizeLogin(draft.phone))) return 'Ce contact possède déjà un compte. Modifiez ses affectations plutôt que de créer un doublon.'
 if (draft.role !== 'admin' && !draft.shopIds.length) return 'Choisissez au moins un shop.'
 if (draft.shopIds.some(id => !data.shops.some(shop => shop.id === id && shop.organizationId === organizationId && shop.active) || actor.role === 'shop-admin' && !actor.shopIds.includes(id))) return 'Un shop sélectionné n’est pas accessible.'
}
export function userManagementError(actor: IdentityUser, target: IdentityUser) {
 if (actor.id === target.id) return 'Utilisez Mon compte pour gérer votre propre accès.'
 if (!creatableRoles(actor).includes(target.role) || actor.role !== 'platform-admin' && actor.organizationId !== target.organizationId) return 'Vous ne pouvez pas modifier cet utilisateur.'
 if (actor.role === 'shop-admin' && !target.shopIds.some(id => actor.shopIds.includes(id))) return 'Cet utilisateur n’appartient pas à votre shop.'
}
export function availableShopAdministrators(actor: IdentityUser, data: AccessDirectory) {
 return actor.role === 'admin' ? data.users.filter(user => user.organizationId === actor.organizationId && user.role === 'shop-admin' && user.status === 'active' && !user.mustChangePassword) : []
}
export function membershipError(actor: IdentityUser, target: IdentityUser, shopIds: string[], data: AccessDirectory) {
 const issue = userManagementError(actor, target); if (issue) return issue
 if (target.role === 'admin') return 'Un administrateur d’organisation conserve son accès à l’ensemble des shops.'
 if (shopIds.some(id => !data.shops.some(shop => shop.id === id && shop.organizationId === target.organizationId && shop.active))) return 'Shop inactif ou d’une autre organisation.'
 if (actor.role === 'shop-admin' && [...target.shopIds.filter(id => !actor.shopIds.includes(id))].some(id => !shopIds.includes(id))) return 'Vous ne pouvez pas retirer l’accès à un autre shop.'
 if (actor.role === 'shop-admin' && shopIds.some(id => !target.shopIds.includes(id) && !actor.shopIds.includes(id))) return 'Vous ne pouvez pas affecter un autre shop.'
 if (data.work.some(work => !work.completed && workAssignedTo(work, target.id) && !shopIds.includes(work.shopId))) return 'Réaffectez d’abord les mises en service et interventions ouvertes de ce shop.'
}
export function assignmentError(actor: IdentityUser, work: IdentityWork, assignee: IdentityUser | undefined, data: AccessDirectory) {
 if (!['admin', 'shop-admin'].includes(actor.role) || !visibleWork(actor, data).some(item => item.id === work.id)) return 'Cette affectation ne relève pas de votre périmètre.'
 if (work.completed) return 'Une activité terminée ne peut plus être réaffectée.'
 if (!assignee || assignee.status !== 'active' || assignee.mustChangePassword || assignee.organizationId !== work.organizationId || !assignee.shopIds.includes(work.shopId) || !['sales', 'technician'].includes(assignee.role)) return 'Choisissez un membre actif de ce shop ayant terminé son activation.'
 if (work.kind === 'intervention' && assignee.role !== 'technician') return 'Une intervention doit être affectée à un technicien.'
}
export function passwordError(password: string) { if (password.length < 15 || password.length > 128) return 'Utilisez entre 15 et 128 caractères. Une phrase de passe est recommandée.' }
