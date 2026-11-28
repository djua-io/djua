import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './shared/styles/globals.css'

const App = import.meta.env.MODE === 'demo' || import.meta.env.VITE_DJUA_MODE === 'demo'
  ? lazy(() => import('./app/App').then(({App}) => ({default: App})))
  : lazy(() => import('./features/connected/ConnectedApp'))

createRoot(document.getElementById('root')!).render(
  <StrictMode><Suspense fallback={<p role="status">Chargement…</p>}><App /></Suspense></StrictMode>,
)
