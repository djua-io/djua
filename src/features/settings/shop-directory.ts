import { readWorkspaceSettings, settingsChanged } from './settings-repository'
/** Stable directory shared with report territory authorization; IDs never follow customer communes. */
export const shopDirectory = readWorkspaceSettings().directory.shops
const refresh = () => shopDirectory.splice(0, shopDirectory.length, ...readWorkspaceSettings().directory.shops)
if (typeof window !== 'undefined') { window.addEventListener(settingsChanged, refresh); window.addEventListener('storage', refresh) }
