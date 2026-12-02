import { canManageOrganizationSettings, defaultPersonalSettings, defaultWorkspaceSettings, mergeSettings, workspaceSettingsError, settingsShapeError, personalSettingsError, type PersonalSettings, type SettingsRole, type WorkspaceSettings } from '../../domain/settings'
import { identityName } from '../../domain/identity-access'
import { formatOrganizationAddress } from '../../domain/organization-registration'
import { demoOrganizationId, workspaceShopId } from '../../domain/workspace-access'
import { isExploringDemo, isDemoWorkspace, workspaceActor, workspaceOrganization, workspaceShops, workspaceStorage as browserStorage } from '../access/workspace'
const workspaceKey = 'djua-settings-orange-cd-v1'
const personalKey = (role: SettingsRole) => `djua-preferences-chris-${role}-v1`
export const settingsChanged = 'djua-settings-changed'
const notify = () => { if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new Event(settingsChanged)) }
function workspaceDefaults(organization = workspaceOrganization()): WorkspaceSettings {
 const defaults = structuredClone(defaultWorkspaceSettings)
 if (isDemoWorkspace()) return defaults
 const profile = organization?.profile
 defaults.organization = { ...defaults.organization, name: organization?.name || 'Djúa', email: '', address: '', phone: '', website: '', legalName: '' }
 if (profile) defaults.organization = { ...defaults.organization, ...profile, address: formatOrganizationAddress(profile.address, profile.country) }
 defaults.directory = { members: [], shops: [], team: [], devices: [] }
 return defaults
}

function preserveOrganizationIdentity(settings: WorkspaceSettings, identity: WorkspaceSettings['organization']): WorkspaceSettings {
 const { name, country, email, phone, address } = identity
 return { ...settings, organization: { ...settings.organization, name, country, email, phone, address } }
}

export function readWorkspaceSettings(): WorkspaceSettings {
 const actor = workspaceActor(), organization = workspaceOrganization(actor), defaults = workspaceDefaults(organization)
 let value: WorkspaceSettings
 try {
  value = mergeSettings(defaults, browserStorage.get<unknown>(workspaceKey, {}))
  if (organization?.profile) value = preserveOrganizationIdentity(value, defaults.organization)
  if (workspaceSettingsError(value, Boolean(actor))) value = defaults
 } catch { value = defaults }
 if (actor) {
  const storedShops = value.directory.shops
  value.directory.members = []
  value.directory.shops = workspaceShops(actor, true).map(shop => {
   const previous = storedShops.find(item => workspaceShopId(item.id) === shop.id)
   return { manager: '', commercials: 0, technicians: 0, ...previous, ...shop, code: shop.code || previous?.code || shop.id.slice(0, 8).toUpperCase(), province: shop.province || previous?.province || shop.city, address: shop.address || '', phone: shop.phone || '', email: shop.email || '', hours: shop.hours || '' }
  })
  value.directory.team = value.directory.team.map(person => ({ ...person, shopId: workspaceShopId(person.shopId) }))
 }
 return value
}
const preferencesId = (role: SettingsRole) => workspaceActor()?.id ?? role
type PreferenceRoot = { personalPreferences?: Partial<Record<string, PersonalSettings>> }
export function readPersonalSettings(role: SettingsRole): PersonalSettings {
 const actor = workspaceActor()
 const defaults = actor ? { ...defaultPersonalSettings, name: identityName(actor), email: actor.email, phone: actor.phone } : defaultPersonalSettings
 try {
  const root = browserStorage.get<PreferenceRoot>(workspaceKey, {})
  const previous = !actor || isExploringDemo() && actor.organizationId === demoOrganizationId
   ? root?.personalPreferences?.[role] || browserStorage.get<unknown>(personalKey(role), {})
   : {}
  const value = mergeSettings(defaults, root?.personalPreferences?.[preferencesId(role)] || previous)
  if (actor) Object.assign(value, { name: defaults.name, email: defaults.email, phone: defaults.phone })
  return personalSettingsError(value, Boolean(actor)) ? structuredClone(defaults) : value
 } catch { return structuredClone(defaults) }
}
function prepareWorkspaceSettings(role: SettingsRole, settings: WorkspaceSettings) {
  const actor = workspaceActor()
  if (actor ? actor.role !== 'admin' : !canManageOrganizationSettings(role)) throw new Error('Seul l’administrateur peut modifier les règles de l’organisation.')
  const previous = readWorkspaceSettings()
  const next = structuredClone(preserveOrganizationIdentity(settings, previous.organization))
  if (actor) next.commissioning = previous.commissioning
  const error = workspaceSettingsError(next, Boolean(actor))
  if (error) throw new Error(error)
  const sections = (Object.keys(next) as (keyof WorkspaceSettings)[]).filter(key => key !== 'audit' && JSON.stringify(next[key]) !== JSON.stringify(previous[key]))
  next.audit = sections.length ? [{ at: new Date().toISOString(), author: readPersonalSettings(role).name, sections }, ...previous.audit].slice(0, 50) : previous.audit
  return next
}
export function saveWorkspaceSettings(role: SettingsRole,settings:WorkspaceSettings) {
 const next=prepareWorkspaceSettings(role,settings),root=browserStorage.get<{personalPreferences?:unknown}>(workspaceKey,{})
 browserStorage.set(workspaceKey,{...next,...(root?.personalPreferences?{personalPreferences:root.personalPreferences}:{})});notify()
}
export function savePersonalSettings(role: SettingsRole, settings: PersonalSettings) {
 const issue=personalSettingsError(settings, Boolean(workspaceActor()));if(issue)throw new Error(issue)
 const root=browserStorage.get<PreferenceRoot>(workspaceKey,{})
 if(root?.personalPreferences || workspaceActor()) browserStorage.set(workspaceKey,{...browserStorage.get<object>(workspaceKey,{}),personalPreferences:{...root?.personalPreferences,[preferencesId(role)]:settings}})
 else browserStorage.set(personalKey(role), settings)
 notify()
}
/** One browser write commits workspace and account drafts together, including images and audit. */
export function saveSettingsBundle(role:SettingsRole, drafts:{workspace?:WorkspaceSettings;personal:PersonalSettings}) {
 const personalIssue=personalSettingsError(drafts.personal, Boolean(workspaceActor()));if(personalIssue)throw new Error(personalIssue)
 if(drafts.workspace && JSON.stringify(drafts.workspace.audit)!==JSON.stringify(readWorkspaceSettings().audit)) throw new Error('La configuration a changé dans un autre onglet. Annulez vos modifications pour charger la dernière version avant de réessayer.')
 const workspace=drafts.workspace?prepareWorkspaceSettings(role,drafts.workspace):browserStorage.get<object>(workspaceKey,{})
 const root=browserStorage.get<PreferenceRoot>(workspaceKey,{})
 browserStorage.set(workspaceKey,{...workspace,personalPreferences:{...root?.personalPreferences,[preferencesId(role)]:structuredClone(drafts.personal)}})
 notify()
}
export function parseSettingsImport(text: string) {
  const parsed: unknown = JSON.parse(text)
  if (!parsed || typeof parsed !== 'object' || !('organization' in parsed) || !('quotes' in parsed)) throw new Error('Ce fichier n’est pas une configuration Djúa.')
  const shape = settingsShapeError(defaultWorkspaceSettings, parsed)
  if(shape) throw new Error(shape)
  const current = readWorkspaceSettings()
  const value = preserveOrganizationIdentity(mergeSettings(workspaceDefaults(), parsed), current.organization)
  value.audit = current.audit
  if (workspaceActor()) {
    value.directory = current.directory
    value.commissioning = current.commissioning
  }
  const issue = workspaceSettingsError(value, Boolean(workspaceActor()))
  if (issue) throw new Error(issue)
  return value
}
