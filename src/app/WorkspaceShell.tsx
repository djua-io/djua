import { SettingsPreferencesProvider } from '../features/settings/preferences'
import { NotificationCenter } from '../features/notifications/NotificationCenter'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Bell, Search } from 'lucide-react'
import { profileCanAccessPath, profileHome, type WorkspaceProfileId } from './navigation'
import { quoteBackNavigation, sizingBackNavigation } from './route-navigation'
import { WorkspaceSidebar, useSidebarState } from './WorkspaceSidebar'
import './workspace-shell.css'

const WorkspaceProfileContext = createContext<WorkspaceProfileId>('sales')
export const useWorkspaceProfile = () => useContext(WorkspaceProfileContext)

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [role, setRole] = useState<WorkspaceProfileId>('sales')
  const { collapsed, setCollapsed } = useSidebarState()
  const back = pathname.startsWith('/dimensionnements/') ? sizingBackNavigation(pathname, search) : quoteBackNavigation(pathname)
  const installationDetail = /^\/installations\/[^/]+(?:\/(?:localisation|integrite))?$/.test(pathname)
  const productPage = /^\/produits\/[^/]+$/.test(pathname)
  const recommendation = pathname.endsWith('/recommandation') || pathname.endsWith('/paiement')
  useEffect(() => {
    if (!profileCanAccessPath(role, pathname)) navigate(profileHome(role), { replace: true })
  }, [role, navigate, pathname])
  return <WorkspaceProfileContext.Provider value={role}><SettingsPreferencesProvider role={role}><div className="shell workspaceShell" data-sidebar={collapsed ? 'collapsed' : 'expanded'}>
    <WorkspaceSidebar role={role} onRoleChange={setRole} collapsed={collapsed} onCollapseChange={setCollapsed} />
    <main><header className={'quotesHeader ' + (recommendation ? 'recommendationHeader' : '')}>
      {installationDetail ? <button className="plain installationBackHeader" onClick={() => navigate('/installations')}><ArrowLeft size={19} /><span>Retour au parc</span></button> : productPage ? <button className="plain installationBackHeader" onClick={() => navigate('/produits')}><ArrowLeft size={19} /><span>Retour au catalogue</span></button> : back ? <button className="plain installationBackHeader" aria-label={back.label} onClick={() => navigate(back.to)}><ArrowLeft size={19} /><span>{back.label}</span></button> : null}
      <span className="spacer" /><label className="globalSearch"><Search size={17} /><input placeholder="Rechercher un client, un devis…" /><kbd>⌘ K</kbd></label><NotificationCenter role={role} />
    </header>{children}</main>
  </div></SettingsPreferencesProvider></WorkspaceProfileContext.Provider>
}
