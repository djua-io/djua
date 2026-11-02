import { canManageOrganizationSettings, defaultPersonalSettings, defaultWorkspaceSettings, workspaceSettingsError, type PersonalSettings, type SettingsRole, type WorkspaceSettings } from '../../domain/settings'
import { browserStorage } from '../../shared/lib/browser-storage'

const workspaceKey = 'djua-settings-orange-cd-v1'
const personalKey = (role: SettingsRole) => `djua-preferences-chris-${role}-v1`
export function readWorkspaceSettings(): WorkspaceSettings {
  const value = browserStorage.get<WorkspaceSettings>(workspaceKey, defaultWorkspaceSettings)
  try { return workspaceSettingsError(value) ? structuredClone(defaultWorkspaceSettings) : structuredClone(value) }
  catch { return structuredClone(defaultWorkspaceSettings) }
}
export function readPersonalSettings(role: SettingsRole): PersonalSettings {
  const value = browserStorage.get<PersonalSettings>(personalKey(role), defaultPersonalSettings)
  if (!value || typeof value.name !== 'string' || typeof value.email !== 'string' || !value.notifications || Object.keys(defaultPersonalSettings.notifications).some(key => typeof value.notifications[key as keyof PersonalSettings['notifications']] !== 'boolean')) return structuredClone(defaultPersonalSettings)
  return structuredClone(value)
}
export function saveWorkspaceSettings(role: SettingsRole, settings: WorkspaceSettings) {
  if (!canManageOrganizationSettings(role)) throw new Error('Seul l’administrateur peut modifier les règles de l’organisation.')
  const error = workspaceSettingsError(settings)
  if (error) throw new Error(error)
  browserStorage.set(workspaceKey, settings)
}
export function savePersonalSettings(role: SettingsRole, settings: PersonalSettings) {
  if (!settings.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email)) throw new Error('Renseignez un nom et une adresse e-mail valides dans Mon compte.')
  browserStorage.set(personalKey(role), settings)
}
