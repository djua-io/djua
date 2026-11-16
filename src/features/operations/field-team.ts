import type { FieldTechnician } from '../../domain/field-operations'
import { readWorkspaceSettings, settingsChanged } from '../settings/data'
/** Stable array identity for existing consumers; saved directory updates refresh its contents. */
export const fieldTeam: FieldTechnician[] = readWorkspaceSettings().directory.team
const refresh = () => fieldTeam.splice(0, fieldTeam.length, ...readWorkspaceSettings().directory.team)
if (typeof window !== 'undefined') { window.addEventListener(settingsChanged, refresh); window.addEventListener('storage', refresh) }
export const technicianName = (id: string) => fieldTeam.find(person => person.id === id)?.name || 'Non affecté'
