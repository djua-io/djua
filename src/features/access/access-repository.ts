import { shopCommunes } from '../../domain/shop-location'
import { registeredOrganization, type OrganizationRegistration } from '../../domain/organization-registration'
import { assignmentError, availableShopAdministrators, identityName, membershipError, normalizeLogin, passwordError, shopProfile, userCreationError, userManagementError, workAssignedTo, type AccessDirectory, type IdentityRole, type IdentityShop, type IdentityUser, type IdentityWork, type ShopProfile, type UserDraft } from '../../domain/identity-access'
import { defaultFieldTeam, defaultShops, type SettingsShop } from '../../domain/settings-catalog'
import { demoOrganizationId, workspaceShopId } from '../../domain/workspace-access'
import { browserStorage } from '../../shared/lib/browser-storage'

const key = 'djua-access-demo-v1', sessionKey = 'djua-access-session-v1', changed = 'djua-access-changed'
type Secret = { salt: string; hash: string; expiresAt?: number }
type Recovery = { userId: string; hash: string; expiresAt: number }
type AccessStore = AccessDirectory & { version: 1; revision: number; workspaceShopsMigrated?: true; secrets: Record<string, Secret>; recovery: Recovery[]; audit: { at: string; actor: string; action: string }[] }
type Session = { userId: string; credentialVersion: number; expiresAt: number; demoPersona?: boolean }
export type InvitationReceipt = { user: IdentityUser; organization: string; password: string; reason: string; expiresAt: number }
export const accessChanged = changed
type WorkspaceWork = {
 read: (organizationId: string) => IdentityWork[]
 assign: (work: IdentityWork, user: IdentityUser, actor: IdentityUser) => void
}
let workspaceWork: WorkspaceWork | undefined
export function connectWorkspaceWork(repository: WorkspaceWork) { workspaceWork = repository }
export function accessDirectory(organizationId: string | null): AccessDirectory {
 const data = readAccess()
 return { organizations: data.organizations, shops: data.shops, users: data.users, work: organizationId ? workspaceWork?.read(organizationId) ?? data.work : [] }
}
const emptyNames = { nom: '', postnom: '', prenom: '' }
const member = (id: string, role: IdentityRole, prenom: string, nom: string, shopIds: string[]): IdentityUser => ({ ...emptyNames, id, role, prenom, nom, organizationId: role === 'platform-admin' ? null : 'orange-demo', email: `${id}@demo.djua.test`, phone: '', shopIds, status: 'active', mustChangePassword: false, credentialVersion: 1 })
export const demoPersonas = [member('djua', 'platform-admin', 'Équipe', 'Djúa', []), member('org', 'admin', 'Chris', 'Martin', []), member('shop', 'shop-admin', 'Sophie', 'Martin', ['demo-gombe']), member('sales', 'sales', 'Grace', 'Nsimba', ['demo-gombe']), member('tech', 'technician', 'Amina', 'Kabongo', ['demo-gombe'])]
function seed(): AccessStore {
 return { version: 1, revision: 0, organizations: [{ id: 'orange-demo', name: 'Orange Énergie · Démo accès', active: true, createdAt: new Date().toISOString() }], shops: [{ id: 'demo-gombe', organizationId: 'orange-demo', name: 'Shop Gombe', city: 'Kinshasa', commune: 'Gombe', active: true }, { id: 'demo-limete', organizationId: 'orange-demo', name: 'Shop Limete', city: 'Kinshasa', commune: 'Limete', active: true }], users: [...demoPersonas, member('org-two', 'admin', 'David', 'Nkosi', [])], work: [
  { id: 'MES-ACCES-01', organizationId: 'orange-demo', shopId: 'demo-gombe', kind: 'commissioning', client: 'Maison Bolingo', subject: 'Installation à planifier', status: 'À planifier', assigneeId: '', completed: false },
  { id: 'MES-ACCES-02', organizationId: 'orange-demo', shopId: 'demo-limete', kind: 'commissioning', client: 'Centre médical', subject: 'Installation planifiée', status: 'Planifiée', assigneeId: '', completed: false },
  { id: 'INT-ACCES-01', organizationId: 'orange-demo', shopId: 'demo-gombe', kind: 'intervention', client: 'Kivu Market', subject: 'Production anormale', status: 'À affecter', assigneeId: '', completed: false },
  { id: 'INT-ACCES-02', organizationId: 'orange-demo', shopId: 'demo-gombe', kind: 'intervention', client: 'Pharmacie Espoir', subject: 'Batterie à vérifier', status: 'En cours', assigneeId: 'tech', completed: false },
 ], secrets: {}, recovery: [], audit: [] }
}
export function readAccess(): AccessStore {
 const value = localStorage.getItem(key)
 const data = value ? JSON.parse(value) as AccessStore : seed()
 if (data.version !== 1 || !Array.isArray(data.users) || !Array.isArray(data.organizations) || !Array.isArray(data.shops)) throw new Error('Le registre local est illisible. Exportez vos données avant de le réinitialiser.')
 if (!data.workspaceShopsMigrated) {
  const legacy = browserStorage.get<{ directory?: { shops?: SettingsShop[] } }>('djua-settings-orange-cd-v1', {})
  for (const shop of legacy.directory?.shops ?? defaultShops) {
   const id = workspaceShopId(shop.id)
   const existing = data.shops.find(item => item.id === id && item.organizationId === demoOrganizationId)
   const { name, city, commune, address, phone, active, code, province, email, hours } = shop
   const migrated = { id, organizationId: demoOrganizationId, name, city, commune, address, phone, active, code, province, email, hours }
   if (!existing) data.shops.push(migrated)
   else Object.assign(existing, migrated)
  }
  data.workspaceShopsMigrated = true
 }
 for (const profile of defaultFieldTeam.filter(item => item.id !== 'TECH-01')) {
  if (data.users.some(user => user.id === profile.id)) continue
  const [prenom, ...nom] = profile.name.split(' ')
  data.users.push(member(profile.id, 'technician', prenom, nom.join(' '), profile.shopId ? [workspaceShopId(profile.shopId)] : []))
 }
 return data
}
function write(data: AccessStore, actor: IdentityUser, action: string) { data.revision++; data.audit = [{ at: new Date().toISOString(), actor: identityName(actor), action }, ...data.audit].slice(0, 200); localStorage.setItem(key, JSON.stringify(data)); window.dispatchEvent(new Event(changed)) }
function requireActor(): IdentityUser { const actor = currentUser(); if (!actor || actor.status !== 'active' || actor.mustChangePassword) throw new Error('Reconnectez-vous avec un compte activé.'); return actor }
export function currentUser(): IdentityUser | null {
 if (typeof sessionStorage === 'undefined') return null
 const value = sessionStorage.getItem(sessionKey); if (!value) return null
 try { const session = JSON.parse(value) as Session, data = readAccess(), user = data.users.find(item => item.id === session.userId); if (!user || session.expiresAt <= Date.now() || user.credentialVersion !== session.credentialVersion || user.status === 'suspended' || user.organizationId && !data.organizations.some(org => org.id === user.organizationId && org.active)) { sessionStorage.removeItem(sessionKey); return null } return user } catch { return null }
}
export function isExploringDemo() {
 try { return Boolean(currentUser() && (JSON.parse(sessionStorage.getItem(sessionKey) || 'null') as Session | null)?.demoPersona) } catch { return false }
}
function setSession(user: IdentityUser, demoPersona = false) { sessionStorage.setItem(sessionKey, JSON.stringify({ userId: user.id, credentialVersion: user.credentialVersion, expiresAt: Date.now() + 8 * 60 * 60 * 1000, demoPersona } satisfies Session)); window.dispatchEvent(new Event(changed)) }
export function signOut() { sessionStorage.removeItem(sessionKey); window.dispatchEvent(new Event(changed)) }
export function enterDemo(id: string) { if (!demoPersonas.some(user => user.id === id)) throw new Error('Profil de démonstration inconnu.'); let data = readAccess(); if (!localStorage.getItem(key)) { localStorage.setItem(key, JSON.stringify(data)); data = readAccess() } const user = data.users.find(item => item.id === id); if (!user || user.status !== 'active') throw new Error('Ce profil a été suspendu.'); setSession(user, true) }
const bytesHex = (bytes: Uint8Array) => [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
const randomValue = () => bytesHex(crypto.getRandomValues(new Uint8Array(18)))
async function digest(value: string) { return bytesHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))) }
async function hashPassword(password: string, salt = randomValue()): Promise<Secret> { const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']); return { salt, hash: bytesHex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 600000, hash: 'SHA-256' }, material, 256))) } }
const fail = (issue?: string) => { if (issue) throw new Error(issue) }
function newUser(organizationId: string, draft: UserDraft): IdentityUser { return { ...draft, nom: draft.nom.trim(), prenom: draft.prenom.trim(), postnom: draft.postnom.trim(), email: normalizeLogin(draft.email), phone: normalizeLogin(draft.phone), id: crypto.randomUUID(), organizationId, shopIds: [...new Set(draft.role === 'admin' ? [] : draft.shopIds)], status: 'invited', mustChangePassword: true, credentialVersion: 1 } }
async function prepareReceipt(user: IdentityUser, organization: string, reason: string) { const password = 'Djua-' + randomValue(), expiresAt = Date.now() + 48 * 60 * 60 * 1000, secret = { ...await hashPassword(password), expiresAt }; return { receipt: { user, organization, reason, password, expiresAt }, secret } }
export async function inviteUser(organizationId: string, draft: UserDraft): Promise<InvitationReceipt> {
 const actor = requireActor(), original = readAccess(); fail(userCreationError(actor, organizationId, draft, original)); const user = newUser(organizationId, draft), prepared = await prepareReceipt(user, original.organizations.find(org => org.id === organizationId)!.name, 'Un accès à votre organisation et à votre équipe vous a été attribué.')
 const latest = readAccess(); fail(userCreationError(requireActor(), organizationId, draft, latest)); latest.users.push(user); latest.secrets[user.id] = prepared.secret; write(latest, actor, `Invitation de ${identityName(user)}`); return prepared.receipt
}
export async function createOrganization(draft: OrganizationRegistration, admins: UserDraft[]): Promise<InvitationReceipt[]> {
 const actor = requireActor(); if (actor.role !== 'platform-admin') throw new Error('La création d’organisations est réservée à l’équipe Djúa.')
 const registered = registeredOrganization(draft)
 if (admins.length < 2 || admins.length > 3) throw new Error('Ajoutez deux ou trois administrateurs pour ouvrir cette organisation.')
 const data = readAccess(), organization = { ...registered, id: crypto.randomUUID(), active: true, createdAt: new Date().toISOString() }; data.organizations.push(organization)
 const users: IdentityUser[] = []
 for (const draft of admins) { fail(userCreationError(actor, organization.id, { ...draft, role: 'admin', shopIds: [] }, data)); const user = newUser(organization.id, { ...draft, role: 'admin', shopIds: [] }); data.users.push(user); users.push(user) }
 const prepared = await Promise.all(users.map(user => prepareReceipt(user, organization.name, `Djúa vous a désigné administrateur de ${organization.name}. Vous pourrez créer les shops et leurs équipes.`)))
 const latest = readAccess(); if (requireActor().role !== 'platform-admin' || latest.revision !== data.revision) throw new Error('Les données ont changé. Vérifiez les administrateurs puis réessayez.')
 latest.organizations.push(organization); latest.users.push(...users); prepared.forEach((item, index) => { latest.secrets[users[index].id] = item.secret }); write(latest, actor, `Création de ${organization.name} avec ${users.length} administrateurs`); return prepared.map(item => item.receipt)
}
export type ShopDraft = Pick<IdentityShop, 'name' | 'city' | 'commune' | 'code' | 'province' | 'email' | 'hours' | 'active'> & { address: string; phone: string }

export function createShop(draft: Omit<ShopDraft, 'active'>, administratorId?: string) {
 return writeShop({ ...draft, active: true }, undefined, administratorId)
}

function validatedShopProfile(draft: Pick<IdentityShop, keyof ShopProfile>, previous?: IdentityShop) {
 const profile = shopProfile(draft)
 const { name, city, commune, province, address, phone, email, hours } = profile
 if (!name.trim()) throw new Error('Renseignez le nom du shop.')
 if ((previous?.city !== city || previous?.commune !== commune) && !shopCommunes(city).includes(commune)) throw new Error('Sélectionnez une commune de la ville choisie.')
 if (phone.trim() && !/^(?:\+|00)?[1-9]\d{7,14}$|^0\d{8,10}$/.test(phone.trim().replace(/[\s().-]/g, ''))) throw new Error('Vérifiez le numéro de téléphone du shop.')
 if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('Vérifiez l’adresse e-mail du shop.')
 return { name: name.trim(), city, commune, province: province.trim(), address: address.trim(), phone: phone.trim(), email: email.trim(), hours: hours.trim() }
}

export function updateShopProfile(shopId: string, draft: ShopProfile, original: ShopProfile) {
 const actor = requireActor()
 const data = readAccess()
 const shop = data.shops.find(item => item.id === shopId && item.organizationId === actor.organizationId)
 if (!shop || (actor.role !== 'admin' && (actor.role !== 'shop-admin' || !actor.shopIds.includes(shopId)))) throw new Error('Vous ne pouvez pas modifier ce shop.')
 if (JSON.stringify(shopProfile(shop)) !== JSON.stringify(shopProfile(original))) throw new Error('Cette fiche a été modifiée. Annulez vos modifications pour charger la version à jour.')
 const profile = validatedShopProfile(draft, shop)
 if (data.shops.some(item => item.id !== shopId && item.organizationId === actor.organizationId && item.name.toLowerCase() === profile.name.toLowerCase())) throw new Error('Ce nom est déjà utilisé par un shop.')
 Object.assign(shop, profile)
 write(data, actor, `Modification du shop ${shop.name}`)
}

export function saveShop(draft: ShopDraft, editingId?: string) {
 return writeShop(draft, editingId)
}

function writeShop(draft: ShopDraft, editingId?: string, administratorId?: string) {
 const actor = requireActor()
 if (actor.role !== 'admin' || !actor.organizationId) throw new Error('Seul l’administrateur de l’organisation peut modifier ses shops.')
 const data = readAccess()
 const previous = data.shops.find(shop => shop.id === editingId && shop.organizationId === actor.organizationId)
 if (editingId && !previous) throw new Error('Shop inaccessible.')
 if (!draft.name.trim() || (!draft.address.trim() && (!previous || previous.address?.trim()))
  || (!draft.phone.trim() && (!previous || previous.phone?.trim()))) throw new Error('Renseignez le nom, l’adresse et le téléphone du shop.')
 const profile = validatedShopProfile(draft, previous), { name } = profile
 const id = previous?.id || crypto.randomUUID(), code = draft.code?.trim().toUpperCase() || id.slice(0, 8).toUpperCase()
 if (data.shops.some(shop => shop.id !== id && shop.organizationId === actor.organizationId && (shop.name.toLowerCase() === name.toLowerCase() || shop.code?.toUpperCase() === code))) throw new Error('Ce nom ou code est déjà utilisé par un shop.')
 if (!draft.active && accessDirectory(actor.organizationId).work.some(work => work.shopId === id && !work.completed)) throw new Error('Terminez les activités ouvertes avant de désactiver ce shop.')
 const shop = { ...profile, id, organizationId: actor.organizationId, active: draft.active, code }
 const administrator = administratorId ? availableShopAdministrators(actor, data).find(user => user.id === administratorId) : undefined
 if (administratorId && !administrator) throw new Error('Sélectionnez un administrateur de shop actif de votre organisation.')
 data.shops = previous ? data.shops.map(item => item.id === id ? shop : item) : [...data.shops, shop]
 if (administrator) administrator.shopIds = [...administrator.shopIds, id]
 write(data, actor, previous ? `Modification du shop ${name}` : `Création du shop ${name}${administrator ? ` · Administrateur : ${identityName(administrator)}` : ''}`)
 return shop
}
export function changeMembership(userId: string, shopIds: string[]) { const actor = requireActor(), data = readAccess(), user = data.users.find(item => item.id === userId); if (!user) throw new Error('Utilisateur introuvable.'); fail(membershipError(actor, user, shopIds, accessDirectory(user.organizationId))); user.shopIds = [...new Set(shopIds)]; write(data, actor, `Affectations de ${identityName(user)} mises à jour`) }
export function changeStatus(userId: string, status: 'active' | 'suspended') { const actor = requireActor(), data = readAccess(), user = data.users.find(item => item.id === userId); if (!user) throw new Error('Utilisateur introuvable.'); fail(userManagementError(actor, user)); if (user.mustChangePassword && status === 'active') throw new Error('L’utilisateur doit d’abord activer son compte avec son invitation.'); if (user.role === 'admin' && status === 'suspended' && data.users.filter(item => item.organizationId === user.organizationId && item.role === 'admin' && item.status !== 'suspended').length <= 2) throw new Error('Conservez au moins deux administrateurs pour cette organisation.'); if (status === 'suspended' && accessDirectory(user.organizationId).work.some(item => workAssignedTo(item, user.id) && !item.completed)) throw new Error('Réaffectez les activités ouvertes avant de suspendre ce compte.'); user.status = status; user.credentialVersion++; write(data, actor, `${identityName(user)} : ${status === 'active' ? 'compte réactivé' : 'accès suspendu'}`) }
export async function renewInvitation(userId: string) { const actor = requireActor(), data = readAccess(), user = data.users.find(item => item.id === userId); if (!user) throw new Error('Utilisateur introuvable.'); fail(userManagementError(actor, user)); const prepared = await prepareReceipt(user, data.organizations.find(org => org.id === user.organizationId)?.name || 'Djúa', 'Votre administrateur a renouvelé votre accès. L’ancien mot de passe temporaire ne fonctionne plus.'); const latest = readAccess(), target = latest.users.find(item => item.id === userId)!; fail(userManagementError(requireActor(), target)); target.status = 'invited'; target.mustChangePassword = true; target.credentialVersion++; latest.secrets[target.id] = prepared.secret; write(latest, actor, `Accès temporaire renouvelé pour ${identityName(user)}`); return { ...prepared.receipt, user: target } }
export function assignWork(workId: string, userId: string, kind?: IdentityWork['kind']) {
 const actor = requireActor(), data = accessDirectory(actor.organizationId)
 const work = data.work.find(item => item.id === workId && (!kind || item.kind === kind))
 if (!work) throw new Error('Activité introuvable.')
 const user = data.users.find(user => user.id === userId)
 fail(assignmentError(actor, work, user, data))
 if (workspaceWork) {
  workspaceWork.assign(work, user!, actor)
  window.dispatchEvent(new Event(changed))
 } else {
  const stored = readAccess()
  stored.work.find(item => item.id === workId)!.assigneeId = userId
  write(stored, actor, `${work.id} affecté à ${identityName(user!)}`)
 }
}
export async function signIn(login: string, password: string) {
 const attemptsKey = 'djua-demo-login-attempts', attempts = JSON.parse(sessionStorage.getItem(attemptsKey) || '{"count":0,"until":0}') as { count: number; until: number }
 if (attempts.until > Date.now()) throw new Error('Trop de tentatives. Réessayez dans quelques minutes.')
 const data = readAccess(), identifier = normalizeLogin(login), user = data.users.find(item => identifier && [item.email, item.phone].filter(Boolean).map(normalizeLogin).includes(identifier)), secret = user && data.secrets[user.id]
 const calculated = await hashPassword(password, secret?.salt || 'unknown-demo-account')
 if (!user || !secret || calculated.hash !== secret.hash || user.status === 'suspended' || secret.expiresAt && secret.expiresAt < Date.now() || user.organizationId && !data.organizations.some(org => org.id === user.organizationId && org.active)) { const count = attempts.until && attempts.until <= Date.now() ? 1 : attempts.count + 1; sessionStorage.setItem(attemptsKey, JSON.stringify({ count, until: count >= 5 ? Date.now() + 5 * 60 * 1000 : 0 })); throw new Error('Identifiant ou mot de passe incorrect, ou accès temporaire expiré. Contactez votre administrateur si nécessaire.') }
 const latest = readAccess().users.find(item => item.id === user.id); if (!latest || latest.credentialVersion !== user.credentialVersion || latest.status === 'suspended') throw new Error('Votre accès a changé. Reconnectez-vous.'); sessionStorage.removeItem(attemptsKey); setSession(latest); return latest
}
export async function changePassword(oldPassword: string, password: string) { fail(passwordError(password)); const actor = currentUser(); if (!actor) throw new Error('Reconnectez-vous.'); const data = readAccess(), secret = data.secrets[actor.id]; if (!secret || (await hashPassword(oldPassword, secret.salt)).hash !== secret.hash || secret.expiresAt && secret.expiresAt < Date.now()) throw new Error('Le mot de passe actuel est incorrect ou expiré.'); if (oldPassword === password) throw new Error('Choisissez un mot de passe différent du mot de passe temporaire ou actuel.'); const next = await hashPassword(password), latest = readAccess(), user = latest.users.find(item => item.id === actor.id)!; if (user.credentialVersion !== actor.credentialVersion) throw new Error('Votre accès a changé. Reconnectez-vous.'); latest.secrets[user.id] = next; user.mustChangePassword = false; user.status = 'active'; user.credentialVersion++; latest.recovery = latest.recovery.filter(item => item.userId !== user.id); write(latest, user, 'Mot de passe modifié'); setSession(user) }
/** Local receipt only. A production API must deliver the token out of band. */
export async function requestRecovery(login: string): Promise<{ token: string; login: string } | null> { const identifier = normalizeLogin(login), data = readAccess(), user = data.users.find(item => [item.email, item.phone].filter(Boolean).map(normalizeLogin).includes(identifier) && item.status !== 'suspended'); if (!user || !data.secrets[user.id]) return null; const token = randomValue(), hash = await digest(token), latest = readAccess(); latest.recovery = [...latest.recovery.filter(item => item.userId !== user.id && item.expiresAt > Date.now()), { userId: user.id, hash, expiresAt: Date.now() + 15 * 60 * 1000 }]; localStorage.setItem(key, JSON.stringify(latest)); return { token, login: identifier } }
export async function resetPassword(token: string, password: string) { fail(passwordError(password)); const hash = await digest(token), data = readAccess(), recovery = data.recovery.find(item => item.hash === hash && item.expiresAt > Date.now()), user = data.users.find(item => item.id === recovery?.userId && item.status !== 'suspended'); if (!recovery || !user) throw new Error('Ce code est invalide, expiré ou a déjà été utilisé.'); const secret = await hashPassword(password), latest = readAccess(); if (!latest.recovery.some(item => item.hash === hash && item.expiresAt > Date.now()) || latest.users.find(item => item.id === user.id)?.credentialVersion !== user.credentialVersion) throw new Error('Ce code n’est plus disponible. Recommencez la demande.'); latest.secrets[user.id] = secret; latest.users = latest.users.map(item => item.id === user.id ? { ...item, status: 'active', mustChangePassword: false, credentialVersion: item.credentialVersion + 1 } : item); latest.recovery = latest.recovery.filter(item => item.userId !== user.id); write(latest, user, 'Mot de passe réinitialisé'); signOut() }
