import { BrowserRouter } from 'react-router-dom'
import { BuildingSizingPage, SizingCustomerDetailsPage, SizingProjectTypePage } from '../features/sizing'
import { CommissioningPage, InterventionsPage } from '../features/operations'
import { DjuaApp } from './legacy/DjuaApp'
import { useWorkspaceProfile } from './WorkspaceShell'
import { profileCanAccessPath } from './navigation'

function CommissioningRoute() {
  const role = useWorkspaceProfile()
  return <CommissioningPage canValidate={profileCanAccessPath(role, '/mise-en-service')} />
}

/**
 * Application composition root. Providers and application-wide boundaries
 * belong here; feature routes remain in the implementation being migrated.
 */
export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <DjuaApp newSizingEntry={<SizingProjectTypePage />} buildingSizingEntry={<BuildingSizingPage />} customerDetailsEntry={<SizingCustomerDetailsPage />} commissioningEntry={<CommissioningRoute />} interventionsEntry={<InterventionsPage />} />
    </BrowserRouter>
  )
}
