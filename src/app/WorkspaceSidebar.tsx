import { isExploringDemo, signedInHome, signOut } from '../features/access'
import { workspaceShops } from '../features/access/workspace'
import { identityName, identityRoleLabels, type IdentityUser } from '../domain/identity-access'
import { useWorkspaceSettings, usePersonalSettings } from '../features/settings/preferences'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronDown, CircleHelp, FilePlus2, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Drawer, PersonAvatar } from '../shared/ui'
import chrisPortrait from '../assets/chris-demo-portrait.png'
import { browserStorage } from '../shared/lib/browser-storage'
import { names, signedInNavigationGroups, type WorkspaceProfileId } from './navigation'

const preferenceKey = 'djua-sidebar-collapsed-v1'
export function useSidebarState() {
  const [preference, setPreference] = useState<boolean | null>(() => {
    const stored = browserStorage.get<unknown>(preferenceKey, null)
    return typeof stored === 'boolean' ? stored : null
  })
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width:1000px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(max-width:1000px)')
    const change = () => setCompact(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  const collapsed = preference ?? compact
  const setCollapsed = (next: boolean) => {
    setPreference(next)
    try { browserStorage.set(preferenceKey, next) } catch { /* The control remains usable when browser storage is unavailable. */ }
  }
  return { collapsed, setCollapsed }
}

export function WorkspaceSidebar({ user, role, collapsed, onCollapseChange }: { user: IdentityUser; role: WorkspaceProfileId; collapsed: boolean; onCollapseChange: (collapsed: boolean) => void }) {
  const settings = useWorkspaceSettings(), personal = usePersonalSettings(role)
  const navigate = useNavigate()
  const brand = user.organizationId ? settings.organization.name : 'Djúa'
  const profileName = identityName(user)
  const profilePhoto = personal.photo || (user.id === 'org' ? chrisPortrait : undefined)
  const home = signedInHome(user.role)
  const navigation = signedInNavigationGroups(user.role)
  const canStartQuote = (user.role === 'sales' || user.role === 'technician') && workspaceShops(user).length > 0
  const [accountOpen, setAccountOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [menuPosition, setMenuPosition] = useState({ left: 12, top: 12 })
  const account = useRef<HTMLButtonElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const profileLabel = identityRoleLabels[user.role]
  const closeAccount = (restoreFocus = false) => { setAccountOpen(false); if (restoreFocus) account.current?.focus() }
  const afterNavigation = () => { if (window.matchMedia('(max-width:700px)').matches) onCollapseChange(true) }

  useEffect(() => {
    if (collapsed || accountOpen || helpOpen) return
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && window.matchMedia('(max-width:700px)').matches) { onCollapseChange(true); toggle.current?.focus() }
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [collapsed, accountOpen, helpOpen, onCollapseChange])

  useLayoutEffect(() => {
    if (!accountOpen) return
    const place = () => {
      const anchor = account.current?.getBoundingClientRect()
      if (anchor) {
        const height = Math.min((menu.current?.scrollHeight ?? 300) + 2, window.innerHeight - 24)
        setMenuPosition({ left: Math.max(12, Math.min(anchor.left, window.innerWidth - 292)), top: Math.max(12, anchor.top - height - 8) })
      }
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [accountOpen, collapsed])
  useEffect(() => {
    if (!accountOpen) return
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    const outside = (event: MouseEvent) => { if (!menu.current?.contains(event.target as Node) && !account.current?.contains(event.target as Node)) setAccountOpen(false) }
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setAccountOpen(false); account.current?.focus() }
      const items = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
      const index = items.indexOf(document.activeElement as HTMLElement)
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault()
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
        items[next]?.focus()
      }
      if (event.key === 'Tab') { setAccountOpen(false) }
    }
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', keyboard)
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', keyboard) }
  }, [accountOpen])

  return <>
    {!collapsed && <button className="workspaceSidebarBackdrop" type="button" aria-label="Fermer la navigation" onClick={() => onCollapseChange(true)} />}
    <aside className="workspaceSidebar" aria-label="Navigation de l’espace de travail">
      <div className="workspaceSidebarTop"><Link to={home} className="workspaceBrand" aria-label={brand + " · Accueil"} title={brand} onClick={afterNavigation}><i>{user.organizationId && settings.organization.logo ? <img src={settings.organization.logo} alt="" style={{width:25,height:25,objectFit:"contain"}} /> : brand.slice(0,1)}</i><span className="workspaceBrandText">{brand}</span></Link><button ref={toggle} className="workspaceSidebarToggle" type="button" aria-label={collapsed ? 'Développer la navigation' : 'Réduire la navigation'} title={collapsed ? 'Développer la navigation' : 'Réduire la navigation'} aria-expanded={!collapsed} aria-controls="workspace-navigation" onClick={() => onCollapseChange(!collapsed)}>{collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}</button></div>
      {canStartQuote && <Link className="workspaceNewQuote" to="/dimensionnements/nouveau" aria-label="Nouveau devis" title="Nouveau devis" onClick={afterNavigation}><FilePlus2 size={18} /><span className="workspaceSidebarLabel">Nouveau devis</span></Link>}
      <nav id="workspace-navigation" className="workspaceNav" aria-label="Navigation principale">
        {navigation.map(({ label, links }) => <div key={label} role="group" aria-label={label} className="workspaceNavGroup">
          <div className="workspaceNavGroupTitle" aria-hidden="true">{label}</div>
          {links.map(({ label: name, to }) => {
            const Icon = names[name]
            return <NavLink to={to} key={to} aria-label={name} title={name} className={({ isActive }) => isActive ? 'active' : ''} onClick={afterNavigation}>
              <Icon size={19} aria-hidden="true" /><span className="workspaceSidebarLabel">{name}</span>
            </NavLink>
          })}
        </div>)}
      </nav>
      <div className="workspaceSidebarFooter">
        <button ref={account} className="workspaceAccountButton" type="button" aria-label={"Compte de " + profileName} title={`Compte de ${profileName} · ${profileLabel}`} aria-haspopup="menu" aria-expanded={accountOpen} aria-controls={accountOpen ? 'workspace-account-menu' : undefined} onClick={() => setAccountOpen(previous => !previous)}><PersonAvatar name={profileName} src={profilePhoto} size={32} /><span className="workspaceSidebarLabel"><b>{profileName}</b><small>{profileLabel}</small></span><ChevronDown className="workspaceAccountChevron" size={16} /></button>
        <button className="workspaceHelpButton" type="button" aria-label="Besoin d’aide ?" title="Besoin d’aide ?" onClick={() => setHelpOpen(true)}><CircleHelp size={20} /><span className="workspaceSidebarLabel"><b>Besoin d’aide ?</b><small>Consultez les repères Djúa</small></span></button>
      </div>
    </aside>
    {accountOpen && createPortal(<div ref={menu} id="workspace-account-menu" className="workspaceAccountMenu" role="menu" aria-label="Mon compte" style={menuPosition}><div className="workspaceAccountMenuHeading"><b>{profileName}</b><small>{profileLabel}</small></div><Link role="menuitem" to="/parametres?section=account" onClick={() => closeAccount()}>Mon compte et mes préférences</Link>{isExploringDemo() && <button type="button" role="menuitem" onClick={() => { closeAccount(); signOut(); navigate('/connexion', { state: { explore: true } }) }}>Changer de profil de démonstration</button>}<button type="button" role="menuitem" onClick={() => { closeAccount(); signOut(); navigate('/connexion') }}>Se déconnecter</button></div>, document.body)}
    {helpOpen && <Drawer title="Besoin d’aide ?" subtitle="Les repères pour utiliser Djúa" onClose={() => setHelpOpen(false)}><div className="workspaceHelpContent"><p>Retrouvez chaque étape du parcours client dans le menu principal. Les filtres permettent d’affiner les listes sans modifier vos dossiers.</p>{user.organizationId && [
      { label: 'Devis', to: '/devis', description: 'Consulter les propositions et suivre les réponses des clients.' },
      { label: 'Mise en service', to: '/mise-en-service', description: 'Planifier une installation et compléter ses contrôles.' },
      { label: 'Parc solaire', to: '/installations', description: 'Consulter la production, la consommation et l’intégrité.' },
      { label: 'Interventions', to: '/interventions', description: 'Qualifier un problème, affecter un technicien et suivre la résolution.' },
    ].map(item => <Link key={item.to} to={item.to} onClick={() => { setHelpOpen(false); afterNavigation() }}><span><b>{item.label}</b><small>{item.description}</small></span><ArrowRight size={18} /></Link>)}</div></Drawer>}
  </>
}
