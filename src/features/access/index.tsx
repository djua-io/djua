import { Component, Fragment, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { Button } from '../../shared/ui'
import { LoginPage, PasswordChangePage, RecoveryPage } from './AuthPages'
import { accessHome, legacyAccessSections, organizationCreationPath, shopUsersPath, userCreationPath } from './access-navigation'
import { useAccessSession } from './AccessSession'
import { selectedWorkspaceShop } from './workspace'
import './access.css'
export { AccessSettingsPanel } from './AccessSettingsPanel'
export { ShopManagementPage } from './ShopManagementPage'
export { ShopHoursEditor } from './ShopHoursEditor'
export { ShopUsersPage } from './ShopUsersPage'
export { OrganizationCreationPage, ShopCreationPage, UserCreationPage } from './AccessCreationPages'
export { ShopLocationFields } from './ShopLocationFields'
export { useAccessSession } from './AccessSession'
export { defaultSettingsSection, organizationCreationPath, shopCreationPath, shopUsersPath, signedInHome, userCreationPath, type AccessSection } from './access-navigation'
export { OperationalShopPicker } from './OperationalShopPicker'
export { connectWorkspaceWork, isExploringDemo, signOut, updateShopProfile } from './access-repository'
export function AccessRoutes({ children }: { children: ReactNode }) { return <AccessErrorBoundary><AccessRouteContent>{children}</AccessRouteContent></AccessErrorBoundary> }
function AccessRouteContent({ children }: { children: ReactNode }) {
 const { pathname, search } = useLocation(), { user } = useAccessSession()
 if (pathname === '/connexion') return <LoginPage />
 if (pathname === '/premiere-connexion') return <PasswordChangePage first />
 if (pathname === '/modifier-mot-de-passe') return <PasswordChangePage />
 if (pathname === '/mot-de-passe-oublie') return <RecoveryPage />
 if (!user) return <Navigate replace to="/connexion" state={{ from: pathname + search }} />
 if (user.mustChangePassword) return <Navigate replace to="/premiere-connexion" />
 const path = pathname.toLowerCase().replace(/\/+$/, '')
 const legacySection = legacyAccessSections.get(path)
 const params = new URLSearchParams(search)
 if (user.role === 'shop-admin' && (legacySection === 'access' || path === '/parametres' && params.get('section') === 'access')) {
  params.delete('section')
  return <Navigate replace to={{ pathname: shopUsersPath, search: params.toString() }} />
 }
 if (path === '/acces' || path.startsWith('/acces/')) {
  const section = legacySection
  if (section) params.set('section', section)
  return <Navigate replace to={section ? '/parametres?' + params : accessHome(user.role)} />
 }
 if (user.role === 'platform-admin' && !['/parametres', organizationCreationPath, userCreationPath].includes(path)) return <Navigate replace to={accessHome(user.role)} />
 const scopeKey = [user.id, user.role, ...user.shopIds, selectedWorkspaceShop(user)?.id].join(':')
 return <Fragment key={scopeKey}>{children}</Fragment>
}
class AccessErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
 state = { failed: false }
 static getDerivedStateFromError() { return { failed: true } }
 render() { return this.state.failed ? <main className="accessFailure"><ShieldCheck size={32} /><h1>Le registre local est indisponible</h1><p>Vérifiez que le stockage du navigateur est autorisé, puis rechargez la page. Aucune donnée n’a été effacée.</p><Button onClick={() => window.location.reload()}>Réessayer</Button></main> : this.props.children }
}
