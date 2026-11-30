import { CalendarClock, CalendarDays, Check, CircleAlert, FileText, House, MapPin, Phone, UserRound, Wrench } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { InstallationSummary } from '../../domain/installations'
import { DetailCard, DetailLayout, PhoneLink } from '../../shared/ui'
import { OperationsBadge } from '../operations/ui'
import type { CompletedIntervention } from './InstallationInterventionsTable'

export function InstallationInterventionReport({ installation, ticket, date, technician, recordedBy }: CompletedIntervention & { installation: InstallationSummary }) {
  const [tab, setTab] = useState<'overview' | 'report'>('overview')
  const address = installation.address || installation.location
  const outcome = ticket.status === 'Clôturé' ? 'L’intervention a été clôturée' : 'L’intervention a été résolue'
  const facts = [
    { icon: CircleAlert, label: 'Problème signalé', value: ticket.problem, tone: 'orange' },
    { icon: UserRound, label: 'Technicien responsable', value: technician, tone: 'green' },
    { icon: CalendarClock, label: 'Date de résolution', value: date, tone: 'blue' },
    { icon: MapPin, label: 'Site d’intervention', value: address, tone: 'purple' },
  ]

  return <section className="workspacePage installationInterventionReportPage">
    <DetailLayout sidebarLabel="Contexte de l’intervention" sidebar={<>
      <DetailCard title="Résumé de l’intervention"><dl className="detailFacts">
        <dt><FileText size={16} />Référence</dt><dd>{ticket.ticketId}</dd>
        <dt><Wrench size={16} />Mode de traitement</dt><dd>{ticket.mode}</dd>
        <dt><CalendarDays size={16} />Date de résolution</dt><dd>{date}</dd>
        <dt><UserRound size={16} />Technicien responsable</dt><dd>{technician}</dd>
        {recordedBy && recordedBy !== technician && <><dt>Résolution enregistrée par</dt><dd>{recordedBy}</dd></>}
      </dl></DetailCard>
      <DetailCard title="Installation et client"><dl className="detailFacts">
        <dt><House size={16} />Installation</dt><dd><Link to={`/installations/${encodeURIComponent(installation.id)}`}>{installation.id}</Link></dd>
        <dt><UserRound size={16} />Client</dt><dd>{installation.client}</dd>
        {ticket.phone && <><dt><Phone size={16} />Téléphone</dt><dd><PhoneLink phone={ticket.phone} /></dd></>}
        <dt><MapPin size={16} />Site</dt><dd>{address}</dd>
      </dl></DetailCard>
    </>}>
      <div className="installationReportMain">
        <div className="workspaceHeading installationReportTitle">
          <h1>Intervention {ticket.ticketId} <OperationsBadge text={ticket.status} /></h1>
          <p>{installation.client} · {installation.id} · {ticket.mode}</p>
        </div>
        <div className="detailMetaCard" aria-label="Informations essentielles">
          <div className="detailClient"><i><UserRound size={24} /></i><span><b>{installation.client}</b><small>{installation.site}<br />{address}</small></span></div>
          <div><i><CalendarDays size={19} /></i><span><small>Date de résolution</small><b>{date}</b></span></div>
          <div><i><UserRound size={19} /></i><span><small>Technicien</small><b>{technician}</b></span></div>
          <div><i><Wrench size={19} /></i><span><small>Mode de traitement</small><b>{ticket.mode}</b></span></div>
        </div>
        <div className="detailTabs" role="group" aria-label="Vues de l’intervention">
          <button type="button" className={tab === 'overview' ? 'active' : undefined} aria-pressed={tab === 'overview'} onClick={() => setTab('overview')}>Vue d’ensemble</button>
          <button type="button" className={tab === 'report' ? 'active' : undefined} aria-pressed={tab === 'report'} onClick={() => setTab('report')}>Compte rendu</button>
        </div>
        {tab === 'overview' ? <section className="workflowOutcomeCard">
          <header><h2>Suivi de l’intervention</h2></header>
          <div className="workflowOutcomeFacts">{facts.map(({ icon: Icon, label, value, tone }) => <article key={label}>
            <i className={tone}><Icon size={19} /></i><span><small>{label}</small><b>{value}</b></span>
          </article>)}</div>
          <section className="workflowOutcomeNotice"><i><Check size={25} /></i><div>
            <h2>{outcome}</h2>
            <p className="installationInterventionText">{ticket.solution || 'Solution non renseignée.'}</p>
          </div></section>
        </section> : <div className="installationReportSections">
          <DetailCard title="Problème signalé"><p><strong>{ticket.problem}</strong></p>{ticket.measurement && <p className="installationInterventionText">{ticket.measurement}</p>}</DetailCard>
          <DetailCard title="Compte rendu de résolution"><dl className="installationInterventionReport">
            <dt>Cause confirmée</dt><dd>{ticket.cause || 'Non renseignée'}</dd>
            <dt>Solution appliquée</dt><dd>{ticket.solution || 'Non renseignée'}</dd>
            {ticket.note && <><dt>Observations</dt><dd>{ticket.note}</dd></>}
          </dl></DetailCard>
        </div>}
      </div>
    </DetailLayout>
  </section>
}
