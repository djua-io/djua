import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarClock, CircleAlert, ClipboardList, Plus, Radio, Sparkles, UserRound, UsersRound, Wrench, X } from 'lucide-react'
import { interventionTransitionError, matchingTechnicians, openIncidentTicket, technicianLoad, type InterventionPriority, type InterventionTicket, type MonitoringIncident } from '../../domain/interventions'
import { activatableRow, Button, DataTable, PhoneLink, CreationActions, CreationPage, CreationSection, CreationSummary, ExportMenu, FilterPopover, FilterTabs, Input, Select, TableEmptyState } from '../../shared/ui'
import { isDemoWorkspace, workspaceActor } from '../access/workspace'
import { useOrganizationFilters } from '../access/operational-filters'
import { operationalDateKey } from '../../domain/operational-filters'
import { workspaceManager } from '../../domain/workspace-access'
import { getKnownInstallationCoordinates, installationShop, readInstallationRecords } from '../installations'
import { readFieldTeam, technicianName } from './field-team'
import { nextDocumentReference } from '../settings/data'
import { readWorkspaceSettings } from '../settings/data'
import { demoIncidents, formatOperationDate, historyEntry } from './operations-data'
import { readTickets, saveTicket } from './operations-repository'
import { InterventionDetailPage } from './InterventionDetailPage'
import { OperationsBadge, OperationsPagination, OperationsSearch } from './OperationsUI'
import { InterventionKpis } from './OperationKpis'

const skillNames = { production: 'Production solaire', consumption: 'Consommation', communication: 'Communication IoT', integrity: 'Intégrité du kit' }
const priorityOrder: Record<InterventionPriority, number> = { Critique: 0, Haute: 1, Normale: 2 }

function InterventionCreate({ incidents, tickets, initialInstallation, initialIncident, onClose, onCreate }: { incidents: MonitoringIncident[]; tickets: InterventionTicket[]; initialInstallation: string; initialIncident: string; onClose: () => void; onCreate: (incident: MonitoringIncident, mode: 'Sur site' | 'À distance') => string | void }) {
  const [installationRecords] = useState(readInstallationRecords)
  const [manual, setManual] = useState(!incidents.length || !!initialInstallation && !incidents.some(item => item.installationId === initialInstallation))
  const [incidentId, setIncidentId] = useState(initialIncident || (incidents.find(item => item.installationId === initialInstallation && !openIncidentTicket(tickets, item)) || incidents.find(item => item.installationId === initialInstallation) || incidents.find(item => !openIncidentTicket(tickets, item)) || incidents[0])?.id || '')
  const [installationId, setInstallationId] = useState(installationRecords.find(item => item.id === initialInstallation)?.id || installationRecords[0].id)
  const [category, setCategory] = useState<MonitoringIncident['category']>('production')
  const [problem, setProblem] = useState('')
  const [measurement, setMeasurement] = useState('')
  const [priority, setPriority] = useState<InterventionPriority>('Normale')
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'Sur site' | 'À distance'>('Sur site')
  const source = incidents.find(item => item.id === incidentId)
  const installation = installationRecords.find(item => item.id === installationId) || installationRecords[0]
  const position = getKnownInstallationCoordinates(installation.id)
  const incident: MonitoringIncident = manual || !source ? { id: `MAN-${installation.id}-${category}`, installationId: installation.id, client: installation.client, phone: installation.phone || '', address: installation.address, zone: installation.location, latitude: position ? String(position[0]) : '', longitude: position ? String(position[1]) : '', category, problem, measurement, hypothesis: 'Signalement manuel : diagnostic à qualifier.', priority, detectedAt: new Date().toISOString() } : source
  const existing = openIncidentTicket(tickets, incident)
  const policy = readWorkspaceSettings().interventions
  const matches = policy.autoAssign ? matchingTechnicians(incident, readFieldTeam(installationShop(incident.installationId)), tickets, policy.maximumTickets) : []
  return <CreationPage title="Nouveau ticket" description="Qualifiez une anomalie et organisez sa prise en charge." backLabel="Retour aux interventions" onBack={onClose}
    summary={<CreationSummary title="Résumé du signalement" icon={Wrench} items={[
      { label: 'Installation', value: incident.installationId }, { label: 'Priorité', value: incident.priority },
      { label: 'Mode', value: existing?.mode || mode },
    ]} />}>
   <form className="creationForm" onSubmit={event => { event.preventDefault(); setError(onCreate(incident, mode) || '') }}>
    <CreationSection title="Origine du signalement" icon={Radio}><div className="creationFields"><div className="opsSegmented"><button type="button" className={!manual ? 'selected' : ''} aria-pressed={!manual} disabled={!incidents.length} onClick={() => setManual(false)}><Radio size={15} />Alerte du parc</button><button type="button" className={manual ? 'selected' : ''} aria-pressed={manual} onClick={() => setManual(true)}><UserRound size={15} />Signalement manuel</button></div>
      {manual ? <><label>Installation<Select value={installationId} onChange={event => setInstallationId(event.target.value)}>{installationRecords.map(item => <option key={item.id} value={item.id}>{item.id} · {item.client}</option>)}</Select></label><label>Type de problème<Select value={category} onChange={event => setCategory(event.target.value as MonitoringIncident['category'])}>{Object.entries(skillNames).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</Select></label><label>Problème signalé<Input required value={problem} onChange={event => setProblem(event.target.value)} placeholder="Décrire le problème rencontré" /></label><label>Observations et données<textarea required rows={3} value={measurement} onChange={event => setMeasurement(event.target.value)} placeholder="Symptômes, durée, impact sur le client…" /></label><label>Priorité<Select value={priority} onChange={event => setPriority(event.target.value as InterventionPriority)}><option>Normale</option><option>Haute</option><option>Critique</option></Select></label></> : <><label>Alerte à traiter<Select value={incidentId} onChange={event => setIncidentId(event.target.value)}>{incidents.map(item => <option key={item.id} value={item.id}>{item.installationId} · {item.problem}{openIncidentTicket(tickets, item) ? ' · Ticket existant' : ''}</option>)}</Select></label><div className="opsContextCard"><b>{incident.client} · {incident.installationId}</b><span>{incident.problem}</span><span>{incident.measurement}</span><OperationsBadge text={incident.priority} /></div></>}
      {existing && <p className="opsInfo"><ClipboardList size={17} />Le ticket {existing.ticketId} suit déjà ce problème. Il sera ouvert pour éviter un doublon.</p>}
    </div></CreationSection>{!existing && <><CreationSection title="Mode de traitement" icon={Wrench}><div className="creationFields"><label>Prise en charge<Select value={mode} onChange={event => setMode(event.target.value as 'Sur site' | 'À distance')}><option>Sur site</option><option>À distance</option></Select></label><p className="opsHint">Choisissez un traitement à distance si les vérifications avec le client sont suffisantes.</p></div></CreationSection><CreationSection title="Affectation proposée" icon={Sparkles}><div className="opsAssignment"><Sparkles size={19} /><div><b>{matches[0] ? technicianName(matches[0].id) : 'À affecter par le responsable'}</b><p>{matches[0] ? `${incident.zone} · ${skillNames[incident.category]} · Disponible · ${technicianLoad(tickets, matches[0].id)} ticket(s) en cours` : policy.autoAssign ? `Aucun technicien compatible disponible à ${incident.zone}. Le ticket restera dans la file À affecter.` : 'Affectation manuelle configurée. Le ticket sera placé dans la file À affecter.'}</p></div></div><p className="opsHint">Zone, compétence, disponibilité, puis charge de travail la plus faible.</p></CreationSection></>}
    {error && <p className="opsError" role="alert">{error}</p>}
    <CreationActions onCancel={onClose}><Button type="submit">{existing ? <ArrowRight size={16} /> : <Plus size={16} />}{existing ? 'Ouvrir le ticket existant' : 'Créer le ticket'}</Button></CreationActions>
  </form></CreationPage>
}

const tabs = ['Tous', 'À qualifier', 'À affecter', 'Planifiées', 'En cours', 'En attente', 'À clôturer', 'Clôturés']
function inTab(ticket: InterventionTicket, tab: string) {
  return tab === 'Tous' || (tab === 'À qualifier' && ['Nouveau', 'À qualifier'].includes(ticket.status)) || (tab === 'À affecter' && !ticket.technicianId && !['Résolu', 'Clôturé'].includes(ticket.status)) || (tab === 'Planifiées' && ticket.status === 'Intervention planifiée') || (tab === 'À clôturer' && ticket.status === 'Résolu') || (tab === 'Clôturés' && ticket.status === 'Clôturé') || ticket.status === tab
}
export function InterventionsPage() {
  const [params, setParams] = useSearchParams()
  const [tickets, setTickets] = useState(readTickets)
  const installations = readInstallationRecords()
  const canManage = workspaceManager(workspaceActor()), fieldTeam = readFieldTeam()
  const incidents = isDemoWorkspace() ? demoIncidents().filter(incident => installations.some(item => item.id === incident.installationId)) : []
  const creating = params.get('action') === 'nouveau' || params.has('installation')
  const initialInstallation = installations.find(item => item.id === params.get('installation'))?.id ?? ''
  const initialIncident = incidents.find(item => item.id === params.get('alerte'))?.id ?? ''
  const selectedId = params.get('ticket') || ''
  const creationParams = () => {
    const next = new URLSearchParams(params)
    for (const field of ['action', 'installation', 'alerte']) next.delete(field)
    return next
  }
  const startCreation = (incidentId?: string) => {
    const next = creationParams()
    next.delete('ticket')
    next.set('action', 'nouveau')
    if (incidentId) next.set('alerte', incidentId)
    setParams(next)
  }
  const openTicket = (ticketId: string, replace = false) => {
    const next = creationParams()
    next.set('ticket', ticketId)
    setParams(next, { replace })
  }
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('Tous')
  const [priority, setPriority] = useState('Toutes')
  const [technician, setTechnician] = useState('Tous')
  const [page, setPage] = useState(1)
  const scope = useOrganizationFilters(readWorkspaceSettings(), 'Période basée sur la date de détection de l’anomalie.', () => setPage(1))
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const refresh = () => setTickets(readTickets())
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])
  useEffect(() => { setPage(1) }, [query, tab, priority, technician])
  const detectedDate = (incident: MonitoringIncident, timezone: string) => operationalDateKey(incident.detectedAt, timezone)
  const scopedTickets = scope.apply(tickets, ticket => ticket.shopId, detectedDate)
  const filtered = scopedTickets.filter(ticket => inTab(ticket, tab) && (priority === 'Toutes' || ticket.priority === priority) && (technician === 'Tous' || ticket.technicianId === technician) && `${ticket.ticketId} ${ticket.installationId} ${ticket.client} ${ticket.problem} ${ticket.zone}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority] || a.detectedAt.localeCompare(b.detectedAt))
  const selected = tickets.find(ticket => ticket.ticketId === selectedId)
  const awaiting = scope.apply(incidents, incident => installationShop(incident.installationId), detectedDate).filter(incident => !tickets.some(ticket => ticket.id === incident.id))
  const closeCreation = () => setParams(creationParams(), { replace: true })
  const closeSelected = () => { const next = new URLSearchParams(params); next.delete('ticket'); setParams(next) }
  const persist = (next: InterventionTicket) => { try { saveTicket(next); setTickets(readTickets()); return true } catch (error) { setNotice(error instanceof Error ? error.message : 'Enregistrement impossible.'); return false } }
  if (creating && canManage && installations.length > 0 && (!params.has('installation') || initialInstallation)) return <InterventionCreate key={initialInstallation + ':' + initialIncident} initialIncident={initialIncident} incidents={incidents} tickets={tickets} initialInstallation={initialInstallation} onClose={closeCreation} onCreate={(incident, mode) => {
      const existing = openIncidentTicket(tickets, incident)
      if (existing) { openTicket(existing.ticketId, true); setNotice('Le ticket existant a été ouvert. Aucun doublon créé.'); return }
      const policy = readWorkspaceSettings().interventions
      const person = policy.autoAssign ? matchingTechnicians(incident, readFieldTeam(installationShop(incident.installationId)), tickets, policy.maximumTickets)[0] : undefined
      const reference = nextDocumentReference('intervention', tickets.map(t => t.ticketId))
      const ticket: InterventionTicket = { ...incident, ticketId: reference, mode, status: person ? 'Affecté' : 'En attente', technicianId: person?.id || '', scheduledDate: '', note: '', cause: '', solution: '', holdReason: person ? '' : policy.autoAssign ? `Aucun technicien compatible disponible dans la zone ${incident.zone}.` : 'Affectation manuelle configurée : technicien à sélectionner.', closureVerified: false, evidence: [], history: [historyEntry(`Ticket créé depuis ${incident.id.startsWith('MAN-') ? 'un signalement manuel' : 'l’alerte ' + incident.id}.`), historyEntry(person ? `Affectation : ${person.name}. Zone, compétence et disponibilité compatibles ; charge de ${technicianLoad(tickets, person.id)} ticket(s).` : 'Ticket placé dans la file À affecter, visible par le responsable.')] }
      if (!persist(ticket)) return 'Le ticket n’a pas pu être enregistré.'
      openTicket(ticket.ticketId, true)
      setNotice(person ? `Ticket créé et affecté à ${person.name}.` : 'Ticket créé dans la file À affecter.')
    }} />
  if (creating) return <CreationPage title="Nouveau ticket" backLabel="Retour aux interventions" onBack={closeCreation}>
    <TableEmptyState icon={Wrench} title="Création indisponible" description="Un responsable peut créer un ticket pour une installation de son périmètre." />
  </CreationPage>
  if (selected) return <InterventionDetailPage key={selected.ticketId} ticket={selected} tickets={tickets} onBack={closeSelected} onSave={draft => {
      if (selected.status === 'Clôturé') return 'Ce ticket est clôturé.'
      const error = interventionTransitionError({ ...draft, status: selected.status }, draft.status, readWorkspaceSettings().interventions)
      if (error) return error
      if (!draft.technicianId && ['Affecté', 'En attente de contact', 'Intervention planifiée', 'En cours'].includes(draft.status)) return 'Sélectionnez un technicien responsable.'
      const actions = [historyEntry(draft.status !== selected.status ? `Statut : ${draft.status}${draft.status === 'Clôturé' ? ' · résolution vérifiée et clôture validée' : ''}.` : 'Compte rendu mis à jour.')]
      if (draft.technicianId !== selected.technicianId) actions.push(historyEntry(`Responsable : ${technicianName(draft.technicianId)}.`))
      const resolutionTechnician = draft.status === 'Résolu' && selected.status !== 'Résolu'
        ? (draft.technicianId ? technicianName(draft.technicianId) : undefined)
        : selected.resolutionTechnician
      const next = { ...draft, resolutionTechnician, history: [...selected.history, ...actions] }
      if (!persist(next)) return 'Le ticket n’a pas pu être enregistré.'
      setNotice(draft.status === 'Clôturé' ? 'Clôture validée. Le ticket et son historique sont conservés.' : 'Ticket enregistré.')
    }} />
  if (selectedId) return <section className="workspacePage opsPage"><TableEmptyState icon={Wrench} title="Ticket introuvable" description="Ce ticket n’est pas disponible dans ce navigateur." resetLabel="Retour aux interventions" onReset={closeSelected} /></section>
  return <section className="workspacePage opsPage"><div className="workspaceHeading opsPageHeading"><div><h1>Interventions</h1><p>Qualifiez les anomalies, affectez les techniciens et suivez la résolution.</p></div><div className="workspaceActions"><ExportMenu title="Tickets d’intervention" fileName="interventions" columns={['Ticket', 'Installation', 'Client', 'Problème', 'Priorité', 'Technicien', 'Mode', 'Statut', 'Date prévue']} rows={filtered.map(ticket => [ticket.ticketId, ticket.installationId, ticket.client, ticket.problem, ticket.priority, technicianName(ticket.technicianId), ticket.mode, ticket.status, formatOperationDate(ticket.scheduledDate)])} />{canManage && <Button disabled={!installations.length} onClick={() => startCreation()}><Plus size={17} />Nouveau ticket</Button>}</div></div>
    {scope.controls}
    <InterventionKpis tickets={scopedTickets} />
    {notice && <div className="opsNotice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Masquer le message"><X size={15} /></button></div>}
    <section className="opsListPanel"><div className="opsListHeading"><div><h2>Tous les tickets <span>({scopedTickets.length})</span></h2><small className="opsDemoLabel">Données de démonstration</small></div><div className="opsListTools"><OperationsSearch value={query} onChange={setQuery} placeholder="Rechercher un ticket, une installation…" /><FilterPopover title="Filtrer les interventions" value={{ priority, technician }} defaults={{ priority: 'Toutes', technician: 'Tous' }} onApply={draft => { setPriority(draft.priority); setTechnician(draft.technician) }} activeCount={Number(priority !== 'Toutes') + Number(technician !== 'Tous')}>{(draft, setDraft) => <><label>Priorité<Select value={draft.priority} onChange={event => setDraft(current => ({ ...current, priority: event.target.value }))}><option value="Toutes">Toutes les priorités</option><option>Critique</option><option>Haute</option><option>Normale</option></Select></label><label>Technicien<Select value={draft.technician} onChange={event => setDraft(current => ({ ...current, technician: event.target.value }))}><option value="Tous">Tous les techniciens</option><option value="">Non affecté</option>{fieldTeam.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</Select></label></>}</FilterPopover></div></div>
      {canManage && awaiting.length > 0 && <div className="opsAlertQueue"><CircleAlert size={18} /><span><b>{awaiting.length} alerte{awaiting.length > 1 ? 's' : ''} sans ticket</b>Une anomalie du parc attend une prise en charge.</span><button type="button" onClick={() => startCreation(awaiting[0].id)}>Examiner<ArrowRight size={15} /></button></div>}
      <FilterTabs label="Statut des interventions" value={tab} onChange={setTab} options={tabs.map(item=>({value:item,label:item,count:scopedTickets.filter(ticket=>inTab(ticket,item)).length}))} />
      <div className="opsTableScroll"><DataTable className="opsTable opsTicketTable" aria-label="Tickets d’intervention"><thead><tr><th>Ticket / Problème détecté</th><th>Installation / Client</th><th>Priorité</th><th>Responsable</th><th>Suivi</th><th><span className="opsSrOnly">Actions</span></th></tr></thead><tbody>{filtered.slice((page - 1) * 6, page * 6).map(ticket => <tr key={ticket.ticketId} aria-label={`Ouvrir ${ticket.ticketId} · ${ticket.client}`} {...activatableRow(() => openTicket(ticket.ticketId))}><td><button type="button" className="opsIdentity" onClick={() => openTicket(ticket.ticketId)}>{ticket.ticketId}</button><small className="opsProblem">{ticket.problem}</small></td><td><Link className="opsInstallationLink" to={'/installations/' + ticket.installationId}>{ticket.installationId}</Link><small>{ticket.client} · {ticket.zone}</small>{ticket.phone && <small><PhoneLink phone={ticket.phone} /></small>}</td><td><OperationsBadge text={ticket.priority} /></td><td><span className="opsPerson"><span className={'opsAvatar ' + (!ticket.technicianId ? 'unassigned' : '')}>{ticket.technicianId ? technicianName(ticket.technicianId).split(' ').map(name => name[0]).join('') : <UsersRound size={15} />}</span>{technicianName(ticket.technicianId)}</span><small>{ticket.mode}</small></td><td><OperationsBadge text={ticket.status} /><small>{ticket.status === 'Clôturé' ? 'Clôture validée' : ticket.status === 'Résolu' ? 'Validation attendue' : ticket.scheduledDate ? <span className="opsDate"><CalendarClock size={13} />{formatOperationDate(ticket.scheduledDate)}</span> : !ticket.technicianId ? 'File d’attente visible' : 'Date à définir'}</small></td><td><button className="opsRowAction" type="button" aria-label={`Ouvrir ${ticket.ticketId}`} onClick={() => openTicket(ticket.ticketId)}><ArrowRight size={17} /></button></td></tr>)}</tbody></DataTable></div>
      {filtered.length === 0 && <TableEmptyState icon={Wrench} title="Aucun ticket trouvé" description="Modifiez les filtres ou ouvrez un ticket depuis une alerte." onReset={() => {setQuery('');setTab('Tous');setPriority('Toutes');setTechnician('Tous');scope.reset()}} />}
      <OperationsPagination count={filtered.length} page={Math.min(page, Math.max(1, Math.ceil(filtered.length / 6)))} pageSize={6} onChange={setPage} noun="tickets" />
    </section><p className="opsPageFoot"><Radio size={15} />Les tickets sont triés par priorité. Une même anomalie ouverte conserve son ticket.<Link to="/installations">Voir le parc<ArrowRight size={14} /></Link></p>


  </section>
}
