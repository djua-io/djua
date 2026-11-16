import { useEffect, useState } from 'react'
import { readPersonalSettings, readWorkspaceSettings, settingsChanged } from './settings-repository'
import type { SettingsRole } from '../../domain/settings'
export function useWorkspaceSettings() {
  const [settings, setSettings] = useState(readWorkspaceSettings)
  useEffect(() => { const refresh = () => setSettings(readWorkspaceSettings()); window.addEventListener(settingsChanged, refresh); window.addEventListener('storage', refresh); return () => { window.removeEventListener(settingsChanged, refresh); window.removeEventListener('storage', refresh) } }, [])
  return settings
}
export function usePersonalSettings(role: SettingsRole) {
  const [personal, setPersonal] = useState(() => readPersonalSettings(role))
  useEffect(() => { const refresh = () => setPersonal(readPersonalSettings(role)); refresh(); window.addEventListener(settingsChanged, refresh); window.addEventListener('storage', refresh); return () => { window.removeEventListener(settingsChanged, refresh); window.removeEventListener('storage', refresh) } }, [role])
  return personal
}
