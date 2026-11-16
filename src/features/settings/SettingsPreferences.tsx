import { createContext, useContext, type ReactNode } from 'react'
import type { SettingsRole } from '../../domain/settings'
import { defaultWorkspaceSettings } from '../../domain/settings'
import { usePersonalSettings, useWorkspaceSettings } from './use-settings'
const DisplayContext = createContext({...defaultWorkspaceSettings.organization,profileName:'Chris M.'})
export function SettingsPreferencesProvider({role,children}: {role:SettingsRole;children:ReactNode}) {
 const settings=useWorkspaceSettings(),personal=usePersonalSettings(role)
 const value=personal.inheritOrganization ? settings.organization : {...settings.organization,language:personal.language,timezone:personal.timezone,dateFormat:personal.dateFormat,powerUnit:personal.powerUnit,energyUnit:personal.energyUnit}
 return <DisplayContext.Provider value={{...value,profileName:personal.name}}>{children}</DisplayContext.Provider>
}
export function useDisplayPreferences() {
 const p=useContext(DisplayContext)
 const number=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:2})
 return {...p,energy:(wh:number)=>number(p.energyUnit==='kWh'?wh/1000:wh)+' '+p.energyUnit,power:(w:number)=>number(p.powerUnit==='kW'?w/1000:w)+' '+p.powerUnit,date:(date:string)=>new Intl.DateTimeFormat('fr-FR',p.dateFormat==='long'?{day:'numeric',month:'long',year:'numeric',timeZone:p.timezone}:{day:'2-digit',month:'2-digit',year:'numeric',timeZone:p.timezone}).format(new Date(date.length===10?date+'T12:00:00Z':date))}
}
