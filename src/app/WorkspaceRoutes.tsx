import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { signedInHome, useAccessSession } from '../features/access'
import { selectedWorkspaceShop, sizingDraftStorage } from '../features/access/workspace'
import { canReadDemoQuote, readConfiguredQuotes } from '../features/quotes'
import { readInstallationRecords } from '../features/installations'
import { getCatalogueProducts } from '../features/catalogue'
import { signedInCanAccessPath } from './navigation'

export function WorkspaceRoutes({ children }: { children: ReactNode }) {
  const { pathname } = useLocation(), { user } = useAccessSession()
  if (!user) return null
  const home = signedInHome(user.role)
  let segments: string[]
  try { segments = pathname.replace(/\/+$/, '').split('/').slice(1).map(decodeURIComponent) }
  catch { return <Navigate to={home} replace /> }
  if (segments.some((segment, index) => !segment || index !== 1 && (segment.includes('/') || segment.includes('\\')))) return <Navigate to={home} replace />
  const [route = '', id = '', action] = segments
  const module = route.toLowerCase()
  const routePath = '/' + [module, ...segments.slice(1).map(segment => encodeURIComponent(segment.toLowerCase()))].join('/')
  if (!signedInCanAccessPath(user.role, routePath)) return <Navigate to={home} replace />
  if (module === 'devis' && id) {
    const reference = id.toUpperCase(), configured = readConfiguredQuotes().find(quote => quote.id === id)
    if (!configured && !canReadDemoQuote(reference)) return <Navigate to="/devis" replace />
    if (action && (configured || reference !== 'OE-2026-00847')) return <Navigate to={'/devis/' + encodeURIComponent(configured?.id || reference)} replace />
    if (!configured && !action && reference !== id) return <Navigate to={'/devis/' + reference} replace />
  }
  if (module === 'installations' && id && !readInstallationRecords().some(record => record.id === id)) return <Navigate to="/installations" replace />
  if (module === 'produits' && id && !['nouveau', 'importer'].includes(id.toLowerCase()) && !getCatalogueProducts().some(product => product.name === id)) return <Navigate to="/produits" replace />
  if (module === 'dimensionnements' && id && id !== 'nouveau') {
    const demoId = id === 'jean' ? 'OE-2026-00847' : id === 'kivu' ? 'OE-2026-00851' : ''
    if (!canReadDemoQuote(demoId) && !sizingDraftStorage.get(`djua-project-${id}`, null)) return <Navigate to="/dimensionnements/nouveau" replace />
  }
  if (module === 'dimensionnements' && user.role === 'technician' && !selectedWorkspaceShop(user)) return <Navigate to="/devis" replace />
  return children
}
