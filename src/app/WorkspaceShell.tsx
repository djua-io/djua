import { useAccessSession } from '../features/access'
import { SettingsPreferencesProvider } from '../features/settings/preferences'
import { NotificationCenter } from '../features/notifications/NotificationCenter'
import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Search } from 'lucide-react'
import { type WorkspaceProfileId } from './navigation'
import { installationBackNavigation, kitBackNavigation, quoteBackNavigation, sizingBackNavigation } from './route-navigation'
import { WorkspaceSidebar, useSidebarState } from './WorkspaceSidebar'
import './workspace-shell.css'

const WorkspaceProfileContext = createContext<WorkspaceProfileId>('sales')
export const useWorkspaceProfile = () => useContext(WorkspaceProfileContext)

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const main = useRef<HTMLElement>(null)
  const { user } = useAccessSession()
  const role = !user || user.role === 'platform-admin' ? 'admin' : user.role
  const { collapsed, setCollapsed } = useSidebarState()
  const productPage = /^\/produits\/[^/]+$/.test(pathname) && pathname !== '/produits/importer'
  const back = pathname.startsWith('/dimensionnements/') ? sizingBackNavigation(pathname, search)
    : installationBackNavigation(pathname, search) ?? kitBackNavigation(pathname, search) ?? quoteBackNavigation(pathname)
  const recommendation = pathname.endsWith('/recommandation') || pathname.endsWith('/paiement')
  useLayoutEffect(() => {
    if (pathname.startsWith('/dimensionnements/')) main.current?.scrollTo({ top: 0 })
  }, [pathname])
  if (!user) return null
  return <WorkspaceProfileContext.Provider value={role}><SettingsPreferencesProvider role={role}><div className="shell workspaceShell" data-sidebar={collapsed ? 'collapsed' : 'expanded'}>
    <WorkspaceSidebar user={user} role={role} collapsed={collapsed} onCollapseChange={setCollapsed} />
    <main ref={main}><header className={'quotesHeader ' + (recommendation ? 'recommendationHeader' : '')}>
      {productPage ? <button className="plain installationBackHeader" onClick={() => navigate('/produits')}><ArrowLeft size={19} /><span>Retour au catalogue</span></button> : back ? <button className="plain installationBackHeader" aria-label={back.label} onClick={() => navigate(back.to)}><ArrowLeft size={19} /><span>{back.label}</span></button> : null}
      <span className="spacer" />{user.organizationId && <><label className="globalSearch"><Search size={17} /><input placeholder="Rechercher un client, un devis…" /><kbd>⌘ K</kbd></label><NotificationCenter role={role} /></>}
    </header>{children}</main>
  </div></SettingsPreferencesProvider></WorkspaceProfileContext.Provider>
}
