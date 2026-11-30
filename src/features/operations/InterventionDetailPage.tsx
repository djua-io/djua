import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarClock, CircleCheck, MapPin, Save, Sparkles } from 'lucide-react'
import { interventionStatuses, interventionTransitions, matchingTechnicians, technicianLoad, type InterventionPriority, type InterventionStatus, type InterventionTicket } from '../../domain/interventions'
import { Button, DetailCard, DetailLayout, FilterTabs, Input, PersonAvatar, Select } from '../../shared/ui'
import { ClientContactBlock } from '../client-contact'
import {ConfiguredDocumentExport} from '../settings/documents'
import {readWorkspaceSettings} from '../settings/data'
import { workspaceActor } from '../access/workspace'
import { workspaceManager } from '../../domain/workspace-access'
import { readFieldTeam, technicianName } from './field-team'
import { formatOperationDate } from './operations-data'
import { OperationsBadge, OperationsEvidence, OperationsHistory } from './OperationsUI'
import fieldTeamPortrait from '../../assets/field-team-demo.png'
import './intervention-detail.css'

const skillNames = { production: 'Production solaire', consumption: 'Consommation', communication: 'Communication IoT', integrity: 'Intégrité du kit' }

export function InterventionDetailPage({ ticket, tickets, onBack, onSave }: {
  ticket: InterventionTicket; tickets: InterventionTicket[]; onBack: () => void; onSave: (draft: InterventionTicket) => string | undefined
}) {
  const [draft, setDraft] = useState(ticket)
  const [tab, setTab] = useState('overview')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [assignmentNote, setAssignmentNote] = useState('')
  const alert = useRef<HTMLParagraphElement>(null)
  const locked = ticket.status === 'Clôturé'
  const dirty = JSON.stringify(draft) !== JSON.stringify(ticket)
  const policy = readWorkspaceSettings().interventions
  const capacity = policy.maximumTickets
  const targetHours = ticket.priority === 'Critique' ? policy.criticalHours : ticket.priority === 'Haute' ? policy.highHours : policy.normalHours
  const overdue = !['Résolu','Clôturé'].includes(ticket.status) && Date.now() - Date.parse(ticket.detectedAt) > targetHours * 3600000
  const canAssign = workspaceManager(workspaceActor()), fieldTeam = readFieldTeam(ticket.shopId)
  const candidates = matchingTechnicians(ticket, fieldTeam, tickets.filter(item => item.ticketId !== ticket.ticketId), capacity)
  useEffect(() => { setDraft(ticket) }, [ticket])
  useEffect(() => { document.querySelector('main')?.scrollTo(0, 0); window.scrollTo(0, 0) }, [ticket.ticketId])
  useEffect(() => { if (error) { alert.current?.focus(); alert.current?.scrollIntoView({ block: 'center' }) } }, [error])
  const update = <K extends keyof InterventionTicket>(key: K, value: InterventionTicket[K]) => {
    setDraft(current => ({ ...current, [key]: value })); setError(''); setNotice('')
  }
  const save = () => {
    const issue = onSave(draft)
    setError(issue || '')
    if (!issue) { setNotice(draft.status === 'Clôturé' ? 'Clôture validée. Le ticket et son historique sont conservés.' : 'Ticket enregistré.'); setAssignmentNote('') }
  }
  const reset = () => { setDraft(ticket); setError(''); setNotice(''); setAssignmentNote('') }
  const proposeAssignment = () => {
    const person = candidates[0]
    if (person) {
      setDraft(current => ({ ...current, technicianId: person.id, status: ['Nouveau', 'À qualifier', 'En attente'].includes(ticket.status) ? 'Affecté' : current.status }))
      setAssignmentNote(`${person.name} sélectionné : zone et compétence compatibles, disponible, charge de ${technicianLoad(tickets, person.id)} ticket(s). Enregistrez pour confirmer.`)
    } else {
      setDraft(current => ({ ...current, technicianId: '', status: 'En attente', holdReason: `Aucun technicien compatible disponible dans la zone ${ticket.zone}.` }))
      setAssignmentNote('Aucun technicien disponible. Enregistrez pour conserver le ticket dans la file À affecter.')
    }
    setError(''); setNotice('')
  }
  const sidebar = <>
    <DetailCard title="Installation et client">
      <Link className="interventionInstallationLink" to={'/installations/' + ticket.installationId}>{ticket.installationId}<ArrowRight size={16} /></Link>
      <ClientContactBlock client={{ name: ticket.client, phone: ticket.phone }} showActions={false} />
      <ConfiguredDocumentExport kind="intervention" reference={ticket.ticketId} data={{client:[['Client',ticket.client,ticket.phone]],address:[['Site',ticket.zone,ticket.address]],system:[['Problème',ticket.problem,ticket.measurement]],services:[['Cause',ticket.cause,''],['Solution',ticket.solution,'']],salesRepresentative:[['Responsable',technicianName(ticket.technicianId),ticket.mode]],dates:[['Détection',ticket.detectedAt,'']]}}/><p className="interventionAddress"><MapPin size={17} /><span>{ticket.address || 'Adresse non renseignée'}<small>{ticket.zone}</small></span></p>
    </DetailCard>
    <DetailCard title="Responsable de l’intervention"><p className="detailCardNote">Objectif de prise en charge : {targetHours} h après détection.{overdue && <strong> Objectif dépassé</strong>}</p>
      <div className="detailPerson"><PersonAvatar key={ticket.technicianId} name={ticket.technicianId ? technicianName(ticket.technicianId) : ''} src={ticket.technicianId ? fieldTeam.find(t=>t.id===ticket.technicianId)?.photo || fieldTeamPortrait : undefined} /><div><b>{technicianName(ticket.technicianId)}</b><small>{ticket.mode}</small></div></div>
      <p className="detailCardNote">{ticket.technicianId ? `${technicianLoad(tickets, ticket.technicianId)} ticket(s) actifs` : 'Affectez un technicien depuis la vue d’ensemble.'}</p>
    </DetailCard>
    <DetailCard title="Résumé du ticket"><dl className="detailFacts">
      <dt>Référence</dt><dd>{ticket.ticketId}</dd>
      <dt>Statut</dt><dd><OperationsBadge text={ticket.status} /></dd>
      <dt>Priorité</dt><dd><OperationsBadge text={ticket.priority} /></dd>
      <dt>Type d’incident</dt><dd>{skillNames[ticket.category]}</dd>
      <dt>Détection</dt><dd>{formatOperationDate(ticket.detectedAt)}</dd>
      <dt><CalendarClock size={15} />Date prévue</dt><dd>{formatOperationDate(ticket.scheduledDate)}</dd>
    </dl></DetailCard>
  </>
  return <section className="workspacePage interventionDetailPage">
    <button type="button" className="interventionBack" onClick={onBack}><ArrowLeft size={17} />Retour aux interventions</button>
    <form onSubmit={event => { event.preventDefault(); if (!locked) save() }}>
      <div className="interventionHeading"><div><div><h1>Intervention {ticket.ticketId}</h1><OperationsBadge text={ticket.status} /><OperationsBadge text={ticket.priority} /></div><p>{ticket.client} · {ticket.installationId} · {ticket.mode}</p></div><div className="interventionActions"><Link className="button secondary" to={'/installations/' + ticket.installationId}>Voir l’installation<ArrowRight size={17} /></Link>{!locked && <Button type="submit" disabled={!dirty}><Save size={17} />{draft.status === 'Clôturé' ? 'Valider la clôture' : 'Enregistrer le ticket'}</Button>}</div></div>
      <FilterTabs label="Vues du ticket d’intervention" value={tab} onChange={setTab} options={[{ value: 'overview', label: 'Vue d’ensemble' }, { value: 'resolution', label: 'Compte rendu' }, { value: 'history', label: 'Historique' }]} />
      {error && <p ref={alert} tabIndex={-1} role="alert" className="interventionNotice interventionNotice--error">{error}</p>}
      {notice && <p role="status" className="interventionNotice"><CircleCheck size={19} />{notice}</p>}
      {locked && <p className="interventionNotice"><CircleCheck size={19} />Ticket clôturé. Le compte rendu et l’historique restent disponibles en lecture seule.</p>}
      {dirty && !locked && <p className="interventionUnsaved">Modifications non enregistrées</p>}
      <DetailLayout sidebarLabel="Installation, client et responsable" sidebar={sidebar}>
        {tab === 'overview' && <>
          <DetailCard title="Anomalie et diagnostic" meta={<span>{skillNames[ticket.category]}</span>}>
            <h2 className="interventionProblem">{ticket.problem}</h2><p className="detailCardNote">Détectée le {formatOperationDate(ticket.detectedAt)} · {ticket.id}</p>
            <div className="opsContextCard"><b>Données de l’alerte</b><span>{ticket.measurement}</span></div>
            <div className="opsHypothesis"><Sparkles size={19} /><div><b>Hypothèse à confirmer</b><p>{ticket.hypothesis}</p></div></div>
          </DetailCard>
          <DetailCard title="Affectation et planification">
            <div className="interventionFields"><label>Priorité<Select disabled={locked} value={draft.priority} onChange={event => update('priority', event.target.value as InterventionPriority)}><option>Critique</option><option>Haute</option><option>Normale</option></Select></label><label>Mode de traitement<Select disabled={locked} value={draft.mode} onChange={event => update('mode', event.target.value as 'Sur site' | 'À distance')}><option>Sur site</option><option>À distance</option></Select></label></div>
            <label>Technicien responsable<Select disabled={locked || !canAssign} value={draft.technicianId} onChange={event => update('technicianId', event.target.value)}><option value="">Non affecté</option>{fieldTeam.filter(person => candidates.some(candidate => candidate.id === person.id) || person.id === ticket.technicianId).map(person => <option key={person.id} value={person.id}>{person.name} · {technicianLoad(tickets, person.id)} ticket(s)</option>)}</Select></label>
            {!locked && canAssign && <><Button secondary type="button" onClick={proposeAssignment}><Sparkles size={16} />Proposer une affectation</Button><p className="detailCardNote">Critères : {ticket.zone}, {skillNames[ticket.category]}, disponibilité et charge inférieure à {capacity} ticket(s).</p>{assignmentNote && <p className="opsInfo" role="status">{assignmentNote}</p>}</>}
            <div className="interventionFields"><label>Date d’intervention<Input disabled={locked} type="date" value={draft.scheduledDate} onInput={event => update('scheduledDate', event.currentTarget.value)} /></label><label>Statut<Select disabled={locked} value={draft.status} onChange={event => update('status', event.target.value as InterventionStatus)}>{interventionStatuses.filter(status => status === ticket.status || (canAssign || status !== 'Clôturé') && interventionTransitions[ticket.status].includes(status)).map(status => <option key={status}>{status}</option>)}</Select></label></div>
            {draft.status === 'En attente' && <label>Motif de mise en attente<textarea required disabled={locked} rows={3} value={draft.holdReason} onChange={event => update('holdReason', event.target.value)} /></label>}
            {['Résolu', 'Clôturé'].includes(draft.status) && !locked && <p className="detailCardNote">Complétez le compte rendu et vérifiez la résolution avant d’enregistrer.</p>}
          </DetailCard>
          <DetailCard title="Localisation de l’installation"><p className="detailCardNote">Position de référence pour organiser le passage sur site.</p><div className="interventionFields"><label>Latitude<Input disabled={locked} type="number" step="any" min={-90} max={90} value={draft.latitude} onChange={event => update('latitude', event.target.value)} /></label><label>Longitude<Input disabled={locked} type="number" step="any" min={-180} max={180} value={draft.longitude} onChange={event => update('longitude', event.target.value)} /></label></div></DetailCard>
        </>}
        {tab === 'resolution' && <>
          <DetailCard title="Compte rendu de résolution"><label>Observations<textarea disabled={locked} rows={3} value={draft.note} onChange={event => update('note', event.target.value)} placeholder="Échanges client, vérifications et résultats…" /></label><label>Cause confirmée<textarea disabled={locked} rows={3} value={draft.cause} onChange={event => update('cause', event.target.value)} placeholder="À documenter avant de résoudre le ticket" /></label><label>Solution appliquée<textarea disabled={locked} rows={4} value={draft.solution} onChange={event => update('solution', event.target.value)} placeholder="Actions réalisées et résultat obtenu" /></label>{(ticket.status === 'Résolu' || draft.status === 'Clôturé' || locked) && <label className="interventionCheck"><Input disabled={locked} type="checkbox" checked={draft.closureVerified} onChange={event => update('closureVerified', event.target.checked)} /><span>Résolution vérifiée avec le client ou les données disponibles</span></label>}</DetailCard>
          <DetailCard title="Justificatifs" meta={<span>{draft.evidence.length} fichier(s)</span>}><OperationsEvidence readOnly={locked} value={draft.evidence} onChange={value => update('evidence', value)} /></DetailCard>
        </>}
        {tab === 'history' && <DetailCard title="Historique du ticket"><OperationsHistory entries={ticket.history} /></DetailCard>}
      </DetailLayout>
      {dirty && !locked && <div className="interventionSaveBar"><p>Enregistrez les modifications du ticket avant de quitter la page.</p><Button secondary type="button" onClick={reset}>Annuler les modifications</Button><Button type="submit"><Save size={17} />{draft.status === 'Clôturé' ? 'Valider la clôture' : 'Enregistrer le ticket'}</Button></div>}
    </form>
  </section>
}
