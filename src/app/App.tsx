import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { BuildingSizingPage, SizingCustomerDetailsPage, SizingInstallationSitePage, SizingProjectTypePage } from '../features/sizing'
import { legacySizingElectricityRoute, readSizingFlow, sizingSitePath, sizingSiteRoute } from '../features/sizing/sizing-flow'
import { CommissioningPage, formatOperationDate, InterventionsPage, readTickets, technicianName } from '../features/operations'
import { InstallationInterventionsPage } from '../features/installations'
import { assignWorkspaceWork, readWorkspaceWork } from '../features/operations/data'
import { DjuaApp } from './legacy/DjuaApp'
import { useWorkspaceProfile, WorkspaceShell } from './WorkspaceShell'
import { AccessRoutes, connectWorkspaceWork, OrganizationCreationPage, organizationCreationPath, ShopCreationPage, shopCreationPath, ShopManagementPage, ShopUsersPage, shopUsersPath, UserCreationPage, userCreationPath } from '../features/access'
import { WorkspaceRoutes } from './WorkspaceRoutes'
import { SettingsPage } from '../features/settings'
import { KitCreatePage, KitsPage, ShopKitsPanel } from '../features/kits'
import { CatalogueImport } from '../features/catalogue'
import { ConfiguredQuotePage, DemoQuotePage, QuoteListPage, readConfiguredQuotes } from '../features/quotes'

connectWorkspaceWork({ read: readWorkspaceWork, assign: assignWorkspaceWork })

function CommissioningRoute() {
  const role = useWorkspaceProfile()
  return <CommissioningPage canValidate={role === 'admin' || role === 'shop-admin'} />
}

function SettingsRoute() { return <SettingsPage role={useWorkspaceProfile()} /> }

function QuoteDetailRoute() {
  const { id = '' } = useParams()
  const role = useWorkspaceProfile()
  const configured = readConfiguredQuotes().find(quote => quote.id === id)
  return configured ? <ConfiguredQuotePage key={id} initial={configured} /> : <DemoQuotePage key={id} id={id} readOnly={role === 'technician'} />
}

function LegacySizingElectricityRedirect() {
  return <Navigate replace to={sizingSitePath(readSizingFlow(useLocation().search))} />
}

function InstallationInterventionsRoute() {
  return <WorkspaceShell><InstallationInterventionsPage tickets={readTickets()} technicianName={technicianName} formatDate={formatOperationDate} /></WorkspaceShell>
}

/**
 * Application composition root. Providers and application-wide boundaries
 * belong here; feature routes remain in the implementation being migrated.
 */
export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AccessRoutes><WorkspaceRoutes><Routes>
        <Route path="/shops/:shopId?" element={<WorkspaceShell><ShopManagementPage KitsPanel={ShopKitsPanel} /></WorkspaceShell>} />
        <Route path={shopCreationPath} element={<WorkspaceShell><ShopCreationPage /></WorkspaceShell>} />
        <Route path={organizationCreationPath} element={<WorkspaceShell><OrganizationCreationPage /></WorkspaceShell>} />
        <Route path={shopUsersPath} element={<WorkspaceShell><ShopUsersPage /></WorkspaceShell>} />
        <Route path={userCreationPath} element={<WorkspaceShell><UserCreationPage /></WorkspaceShell>} />
        <Route path="/produits/importer" element={<WorkspaceShell><CatalogueImport /></WorkspaceShell>} />
        <Route path="/kits/nouveau" element={<WorkspaceShell><KitCreatePage /></WorkspaceShell>} />
        <Route path="/kits/:kitId?" element={<WorkspaceShell><KitsPage /></WorkspaceShell>} />
        <Route path="/devis" element={<WorkspaceShell><QuoteListPage /></WorkspaceShell>} />
        <Route path="/devis/:id" element={<WorkspaceShell><QuoteDetailRoute /></WorkspaceShell>} />
        <Route path="/installations/:id/interventions/:ticketId?" element={<InstallationInterventionsRoute />} />
        <Route path={sizingSiteRoute} element={<WorkspaceShell><SizingInstallationSitePage /></WorkspaceShell>} />
        <Route path={legacySizingElectricityRoute} element={<LegacySizingElectricityRedirect />} />
        <Route path="*" element={<DjuaApp newSizingEntry={<SizingProjectTypePage />} buildingSizingEntry={<BuildingSizingPage />} customerDetailsEntry={<SizingCustomerDetailsPage />} commissioningEntry={<CommissioningRoute />} interventionsEntry={<InterventionsPage />} settingsEntry={<SettingsRoute />} />} />
      </Routes></WorkspaceRoutes></AccessRoutes>
    </BrowserRouter>
  )
}
