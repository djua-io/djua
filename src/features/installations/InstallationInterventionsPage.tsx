import { Navigate, useLocation, useParams } from 'react-router-dom'
import { completedInstallationInterventions, type InterventionTicket } from '../../domain/interventions'
import { readInstallationRecords } from './commissioned-installations'
import { InstallationInterventionReport } from './InstallationInterventionReport'
import { InstallationInterventionsTable } from './InstallationInterventionsTable'
import { InstallationTabs } from './InstallationTabs'
import './installation-interventions.css'

export function InstallationInterventionsPage({ tickets, technicianName, formatDate }: {
  tickets: InterventionTicket[]
  technicianName: (id: string) => string
  formatDate: (value: string) => string
}) {
  const { id = '', ticketId } = useParams()
  const { search } = useLocation()
  const installation = readInstallationRecords().find(record => record.id === id)
  if (!installation) return <Navigate to="/installations" replace />

  const historyPath = `/installations/${encodeURIComponent(id)}/interventions`
  const interventions = completedInstallationInterventions(tickets, id).map(({ ticket, resolution }) => ({
    ticket,
    date: resolution ? formatDate(resolution.at) : 'Non renseignée',
    technician: ticket.resolutionTechnician || (ticket.technicianId ? technicianName(ticket.technicianId) : 'Non renseigné'),
    recordedBy: resolution?.author,
  }))

  if (ticketId) {
    const report = interventions.find(({ ticket }) => ticket.ticketId === ticketId)
    return report ? <InstallationInterventionReport key={ticketId} {...report} installation={installation} /> : <Navigate to={historyPath + search} replace />
  }

  return <section className="workspacePage installationDetailPage installationInterventionsPage opsPage">
    <header className="workspaceHeading workspacePageHeader"><div><h1>{installation.client}</h1><p>{installation.id} · {installation.site} · {installation.address || installation.location}</p></div></header>
    <InstallationTabs id={id} active="/interventions" />
    <InstallationInterventionsTable interventions={interventions} historyPath={historyPath} />
  </section>
}
