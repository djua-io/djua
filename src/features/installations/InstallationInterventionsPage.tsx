import { ArrowRight, Wrench } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { completedInstallationInterventions, type InterventionTicket } from '../../domain/interventions'
import type { InstallationSummary } from '../../domain/installations'
import { activatableRow, DataTable, DetailCard, DetailLayout, TableEmptyState } from '../../shared/ui'
import { readInstallationRecords } from './commissioned-installations'
import { InstallationTabs } from './InstallationTabs'
import './installation-interventions.css'

export function InstallationInterventionsPage({ tickets, technicianName, formatDate }: {
  tickets: InterventionTicket[]
  technicianName: (id: string) => string
  formatDate: (value: string) => string
}) {
  const { id = '', ticketId } = useParams()
  const { search } = useLocation()
  const navigate = useNavigate()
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
    return report ? <InterventionReport {...report} installation={installation} /> : <Navigate to={historyPath + search} replace />
  }

  return <section className="workspacePage installationDetailPage installationInterventionsPage">
    <header className="workspaceHeading workspacePageHeader"><div><h1>{installation.client}</h1><p>{installation.id} · {installation.site} · {installation.address || installation.location}</p></div></header>
    <InstallationTabs id={id} active="/interventions" />
    <DetailCard title="Interventions terminées" meta={<span>{interventions.length}</span>}>
      {interventions.length ? <div className="installationInterventionTableScroll"><DataTable className="installationInterventionTable">
        <thead><tr><th scope="col">Intervention</th><th scope="col">Date de résolution</th><th scope="col">Technicien</th><th scope="col">Statut</th></tr></thead>
        <tbody>{interventions.map(({ ticket, date, technician }) => {
          const path = `${historyPath}/${encodeURIComponent(ticket.ticketId)}${search}`
          return <tr key={ticket.ticketId} aria-label={`Ouvrir ${ticket.ticketId} · ${ticket.problem}`} {...activatableRow(() => navigate(path))}>
            <td><Link to={path}>{ticket.problem}<ArrowRight size={15} /></Link><small>{ticket.ticketId} · {ticket.mode}</small></td>
            <td>{date}</td><td>{technician}</td><td><span className="installationInterventionStatus">{ticket.status}</span></td>
          </tr>
        })}</tbody>
      </DataTable></div> : <TableEmptyState icon={Wrench} title="Aucune intervention terminée" description="Les interventions résolues ou clôturées de cette installation apparaîtront ici." />}
    </DetailCard>
  </section>
}

function InterventionReport({ installation, ticket, date, technician, recordedBy }: {
  installation: InstallationSummary; ticket: InterventionTicket; date: string; technician: string; recordedBy?: string
}) {
  return <section className="workspacePage installationInterventionsPage">
    <header className="workspaceHeading workspacePageHeader"><div>
      <h1>Intervention {ticket.ticketId}</h1>
      <p>{installation.client} · {installation.id} · {ticket.mode}</p>
    </div><span className="installationInterventionStatus">{ticket.status}</span></header>
    <DetailLayout sidebarLabel="Résumé de l’intervention" sidebar={<>
      <DetailCard title="Résumé de l’intervention"><dl className="detailFacts">
        <dt>Référence</dt><dd>{ticket.ticketId}</dd>
        <dt>Résolution</dt><dd>{date}</dd>
        <dt>Technicien responsable</dt><dd>{technician}</dd>
        {recordedBy && recordedBy !== technician && <><dt>Résolution enregistrée par</dt><dd>{recordedBy}</dd></>}
        <dt>Mode de traitement</dt><dd>{ticket.mode}</dd>
      </dl></DetailCard>
      <DetailCard title="Installation et client"><dl className="detailFacts">
        <dt>Installation</dt><dd>{installation.id}</dd>
        <dt>Client</dt><dd>{installation.client}</dd>
        <dt>Site</dt><dd>{installation.address || installation.location}</dd>
      </dl></DetailCard>
    </>}>
      <DetailCard title="Problème signalé"><p><strong>{ticket.problem}</strong></p>{ticket.measurement && <p className="installationInterventionText">{ticket.measurement}</p>}</DetailCard>
      <DetailCard title="Compte rendu de résolution"><dl className="installationInterventionReport">
        <dt>Cause confirmée</dt><dd>{ticket.cause || 'Non renseignée'}</dd>
        <dt>Solution appliquée</dt><dd>{ticket.solution || 'Non renseignée'}</dd>
        {ticket.note && <><dt>Observations</dt><dd>{ticket.note}</dd></>}
      </dl></DetailCard>
    </DetailLayout>
  </section>
}
