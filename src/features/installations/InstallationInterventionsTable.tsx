import { ArrowRight, CalendarClock, UsersRound, Wrench } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { OperationsBadge, OperationsPagination, OperationsSearch } from '../operations/ui'
import { activatableRow, DataTable, FilterPopover, FilterTabs, Select, TableEmptyState } from '../../shared/ui'
import type { InterventionTicket } from '../../domain/interventions'

export type CompletedIntervention = { ticket: InterventionTicket; date: string; technician: string; recordedBy?: string }

const statuses = ['Tous', 'Résolu', 'Clôturé'] as const
const defaultFilters = { technician: '', mode: '' }
const pageSize = 6
const normalize = (value: string) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '').trim()

export function InstallationInterventionsTable({ interventions, historyPath }: { interventions: CompletedIntervention[]; historyPath: string }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const query = params.get('recherche') || ''
  const activeStatus = statuses.find(status => status === params.get('statut')) ?? 'Tous'
  const filters = { technician: params.get('technicien') || '', mode: params.get('mode') || '' }
  const update = (values: Record<string, string>) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    Object.entries(values).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key))
    setParams(next, { replace: true })
  }
  const technicians = [...new Set(interventions.map(row => row.technician))].sort((a, b) => a.localeCompare(b, 'fr'))
  const search = normalize(query)
  const filtered = interventions.filter(({ ticket, technician }) =>
    normalize(`${ticket.ticketId} ${ticket.problem} ${technician}`).includes(search)
    && (activeStatus === 'Tous' || ticket.status === activeStatus)
    && (!filters.technician || technician === filters.technician)
    && (!filters.mode || ticket.mode === filters.mode))
  const page = Math.min(Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1), Math.max(1, Math.ceil(filtered.length / pageSize)))

  return <section className="opsListPanel">
    <div className="opsListHeading">
      <h2>Interventions terminées <span>({interventions.length})</span></h2>
      <div className="opsListTools">
        <OperationsSearch value={query} onChange={value => update({ recherche: value })} placeholder="Rechercher un ticket, un problème…" />
        <FilterPopover title="Filtrer les interventions" value={filters} defaults={defaultFilters}
          onApply={value => update({ technicien: value.technician, mode: value.mode })} activeCount={Number(Boolean(filters.technician)) + Number(Boolean(filters.mode))}>
          {(draft, setDraft) => <>
            <label>Technicien<Select value={draft.technician} onChange={event => setDraft({ ...draft, technician: event.target.value })}>
              <option value="">Tous les techniciens</option>{technicians.map(name => <option key={name}>{name}</option>)}
            </Select></label>
            <label>Mode de traitement<Select value={draft.mode} onChange={event => setDraft({ ...draft, mode: event.target.value })}>
              <option value="">Tous les modes</option><option>Sur site</option><option>À distance</option>
            </Select></label>
          </>}
        </FilterPopover>
      </div>
    </div>
    <FilterTabs label="Statut des interventions" value={activeStatus} onChange={status => update({ statut: status === 'Tous' ? '' : status })}
      options={statuses.map(status => ({ value: status, label: status, count: status === 'Tous' ? interventions.length : interventions.filter(({ ticket }) => ticket.status === status).length }))} />
    <div className="opsTableScroll"><DataTable className="opsTable opsTicketTable installationInterventionTable" aria-label="Interventions terminées">
      <thead><tr><th scope="col">Ticket / Problème détecté</th><th scope="col">Priorité</th><th scope="col">Technicien</th><th scope="col">Date de résolution</th><th scope="col">Statut</th><th scope="col"><span className="opsSrOnly">Actions</span></th></tr></thead>
      <tbody>{filtered.slice((page - 1) * pageSize, page * pageSize).map(({ ticket, date, technician }) => {
        const path = { pathname: `${historyPath}/${encodeURIComponent(ticket.ticketId)}`, search: params.toString() }
        return <tr key={ticket.ticketId} aria-label={`Ouvrir ${ticket.ticketId} · ${ticket.problem}`} {...activatableRow(() => navigate(path))}>
          <td><Link className="opsInstallationLink" to={path}>{ticket.ticketId}</Link><small className="opsProblem">{ticket.problem}</small></td>
          <td><OperationsBadge text={ticket.priority} /></td>
          <td><span className="opsPerson"><span className="opsAvatar" aria-hidden="true">{ticket.technicianId || ticket.resolutionTechnician ? technician.split(' ').map(part => part[0]).join('') : <UsersRound size={15} />}</span>{technician}</span><small>{ticket.mode}</small></td>
          <td><span className="opsDate"><CalendarClock size={14} />{date}</span></td><td><OperationsBadge text={ticket.status} /></td>
          <td><Link className="opsRowAction" to={path} aria-label={`Ouvrir ${ticket.ticketId}`}><ArrowRight size={17} /></Link></td>
        </tr>
      })}</tbody>
    </DataTable></div>
    {filtered.length === 0 && <TableEmptyState icon={Wrench}
      title={interventions.length ? 'Aucune intervention trouvée' : 'Aucune intervention terminée'}
      description={interventions.length ? 'Modifiez la recherche ou les filtres.' : 'Les interventions résolues ou clôturées de cette installation apparaîtront ici.'}
      onReset={interventions.length ? () => update({ recherche: '', statut: '', technicien: '', mode: '' }) : undefined} />}
    <OperationsPagination count={filtered.length} page={page} pageSize={pageSize} onChange={value => update({ page: String(value) })} noun="interventions" />
  </section>
}
