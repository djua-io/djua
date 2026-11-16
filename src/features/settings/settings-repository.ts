import { canManageOrganizationSettings, defaultPersonalSettings, defaultWorkspaceSettings, mergeSettings, workspaceSettingsError, settingsShapeError, personalSettingsError, type PersonalSettings, type SettingsRole, type WorkspaceSettings } from '../../domain/settings'
import { browserStorage } from '../../shared/lib/browser-storage'
const workspaceKey = 'djua-settings-orange-cd-v1'
const personalKey = (role: SettingsRole) => `djua-preferences-chris-${role}-v1`
export const settingsChanged = 'djua-settings-changed'
const notify = () => { if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new Event(settingsChanged)) }
export function readWorkspaceSettings(): WorkspaceSettings {
  try {
    const value = mergeSettings(defaultWorkspaceSettings, browserStorage.get<unknown>(workspaceKey, {}))
    return workspaceSettingsError(value) ? structuredClone(defaultWorkspaceSettings) : value
  } catch { return structuredClone(defaultWorkspaceSettings) }
}
export function readPersonalSettings(role: SettingsRole): PersonalSettings {
  try {
    const root = browserStorage.get<{ personalPreferences?: Partial<Record<SettingsRole,PersonalSettings>> }>(workspaceKey,{})
    const value = mergeSettings(defaultPersonalSettings, root?.personalPreferences?.[role] || browserStorage.get<unknown>(personalKey(role), {}))
    return personalSettingsError(value) ? structuredClone(defaultPersonalSettings) : value
  } catch { return structuredClone(defaultPersonalSettings) }
}
function prepareWorkspaceSettings(role: SettingsRole, settings: WorkspaceSettings) {
  if (!canManageOrganizationSettings(role)) throw new Error('Seul l’administrateur peut modifier les règles de l’organisation.')
  const error = workspaceSettingsError(settings)
  if (error) throw new Error(error)
  const previous = readWorkspaceSettings()
  const sections = (Object.keys(settings) as (keyof WorkspaceSettings)[]).filter(key => key !== 'audit' && JSON.stringify(settings[key]) !== JSON.stringify(previous[key]))
  const next = structuredClone(settings)
  next.audit = sections.length ? [{ at: new Date().toISOString(), author: readPersonalSettings(role).name, sections }, ...previous.audit].slice(0, 50) : previous.audit
  return next
}
export function saveWorkspaceSettings(role: SettingsRole,settings:WorkspaceSettings) {
 const next=prepareWorkspaceSettings(role,settings),root=browserStorage.get<{personalPreferences?:unknown}>(workspaceKey,{})
 browserStorage.set(workspaceKey,{...next,...(root?.personalPreferences?{personalPreferences:root.personalPreferences}:{})});notify()
}
export function savePersonalSettings(role: SettingsRole, settings: PersonalSettings) {
 const issue=personalSettingsError(settings);if(issue)throw new Error(issue)
 const root=browserStorage.get<{personalPreferences?:Partial<Record<SettingsRole,PersonalSettings>>}>(workspaceKey,{})
 if(root?.personalPreferences) browserStorage.set(workspaceKey,{...readWorkspaceSettings(),personalPreferences:{...root.personalPreferences,[role]:settings}})
 else browserStorage.set(personalKey(role), settings)
 notify()
}
/** One browser write commits workspace and account drafts together, including images and audit. */
export function saveSettingsBundle(role:SettingsRole, drafts:{workspace?:WorkspaceSettings;personal:PersonalSettings}) {
 const personalIssue=personalSettingsError(drafts.personal);if(personalIssue)throw new Error(personalIssue)
 if(drafts.workspace && JSON.stringify(drafts.workspace.audit)!==JSON.stringify(readWorkspaceSettings().audit)) throw new Error('La configuration a changé dans un autre onglet. Annulez vos modifications pour charger la dernière version avant de réessayer.')
 const workspace=drafts.workspace?prepareWorkspaceSettings(role,drafts.workspace):readWorkspaceSettings()
 const root=browserStorage.get<{personalPreferences?:Partial<Record<SettingsRole,PersonalSettings>>}>(workspaceKey,{})
 browserStorage.set(workspaceKey,{...workspace,personalPreferences:{...root?.personalPreferences,[role]:structuredClone(drafts.personal)}})
 notify()
}
export function parseSettingsImport(text: string) {
  const parsed: unknown = JSON.parse(text)
  if (!parsed || typeof parsed !== 'object' || !('organization' in parsed) || !('quotes' in parsed)) throw new Error('Ce fichier n’est pas une configuration Djúa.')
  const shape = settingsShapeError(defaultWorkspaceSettings, parsed)
  if(shape) throw new Error(shape)
  const value = mergeSettings(defaultWorkspaceSettings, parsed)
  value.audit = readWorkspaceSettings().audit
  const issue = workspaceSettingsError(value)
  if (issue) throw new Error(issue)
  return value
}
