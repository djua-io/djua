import { workspaceActor, workspacePersonName } from '../access/workspace'
import { workspaceManager } from '../../domain/workspace-access'
import { quoteShop } from '../quotes/data'
import { nextDocumentReference } from '../settings/data'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarClock, CircleCheck, ClipboardCheck, FolderClock, Plus, Rocket, UsersRound, X } from 'lucide-react'
import { advanceCommissioning, createCommissioningFromAcceptedQuote, commissioningStatus, commissioningStatuses, type CommissioningRecord, type CommissioningStatus } from '../../domain/commissioning'
import { useCommissioningDate } from './useCommissioningDate'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { Button, DataTable, Drawer, ExportMenu, FilterPopover, FilterTabs, Input, KpiCard, KpiGrid, Select, TableEmptyState } from '../../shared/ui'
import { getAcceptedQuotes } from '../quotes'
import { readWorkspaceSettings } from '../settings/data'
import { readFieldTeam, technicianName } from './field-team'
import { formatOperationDate } from './operations-data'
import { commissioningAssignee, createCommission, publishValidatedCommissions, readCommissions, saveCommissioningUpdate } from './operations-repository'
import { CommissioningDetailPage } from './CommissioningDetailPage'
import { OperationsBadge, OperationsPagination, OperationsSearch, OperationsSection } from './OperationsUI'

function CommissioningCreate({ quote, onClose, onCreate }: { quote: QuoteDirectoryEntry; onClose: () => void; onCreate: (quote: QuoteDirectoryEntry, technician: string, date: string) => string | undefined }) {
  const team = workspaceManager(workspaceActor()) ? readFieldTeam(quoteShop(quote)) : []
  const [technician, setTechnician] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  return <Drawer title="Créer le dossier de mise en service" subtitle={'Depuis le devis accepté ' + quote.id} onClose={onClose}>
    <form className="opsDrawerForm" onSubmit={event => { event.preventDefault(); setError(onCreate(quote, technician, date) || '') }}>
      <div className="opsDrawerBody"><OperationsSection title="Devis accepté">
        <div className="opsContextCard"><b>{quote.id} · {quote.client}</b><span>{quote.address}</span><span>{quote.phone}</span><OperationsBadge text="Accepté" /></div>
      </OperationsSection><OperationsSection title="Première affectation"><p className="opsHint">Vous pourrez compléter ces informations dans le dossier.</p><label>Installateur<Select value={technician} onChange={event => setTechnician(event.target.value)}><option value="">À affecter</option>{team.filter(person => person.skills.includes('installation')).map(person => <option key={person.id} value={person.id}>{person.name}{!person.available ? ' · Indisponible' : ''}</option>)}</Select></label><label>Date d’installation<Input type="date" value={date} onInput={event => setDate(event.currentTarget.value)} /></label></OperationsSection>{error && <p className="opsError" role="alert">{error}</p>}</div>
      <div className="opsDrawerFooter"><Button secondary type="button" onClick={onClose}>Annuler</Button><Button type="submit"><Plus size={16} />Créer le dossier</Button></div>
    </form>
  </Drawer>
}

export function CommissioningPage({ canValidate = false }: { canValidate?: boolean }) {
  const actor = workspaceActor(), team = readFieldTeam()
  const policy=readWorkspaceSettings()
  const today = useCommissioningDate()
  const [params, setParams] = useSearchParams()
  const [records, setRecords] = useState<CommissioningRecord[]>(readCommissions)
  const creationQuoteId = params.get('devis') || ''
  const creationQuote = (actor?.role === 'technician' ? [] : getAcceptedQuotes()).find(quote => quote.id === creationQuoteId)
  const selectedId = params.get('dossier') || ''
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('Tous')
  const [technician, setTechnician] = useState('Tous')
  const [zone, setZone] = useState('Toutes')
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const refresh = () => setRecords(readCommissions())
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])
  useEffect(() => { setPage(1) }, [query, status, technician, zone])
  const filtered = records.filter(record => (status === 'Tous' || commissioningStatus(record, today, policy.commissioning.graceDays) === status) && (technician === 'Tous' || commissioningAssignee(record) === technician) && (zone === 'Toutes' || record.zone === zone) && `${record.id} ${record.installationId} ${record.client} ${record.phone} ${record.address} ${record.quoteId}`.toLowerCase().includes(query.toLowerCase()))
  const selected = records.find(record => record.id === selectedId)
  const count = (statuses: CommissioningStatus[]) => records.filter(record => statuses.includes(commissioningStatus(record, today, policy.commissioning.graceDays))).length
  const closeCreation = () => { if (params.has('devis')) { const next = new URLSearchParams(params); next.delete('devis'); setParams(next, { replace: true }) } }
  const closeSelected = () => { const next = new URLSearchParams(params); next.delete('dossier'); setParams(next) }
  const openRecord = (id: string) => { const next = new URLSearchParams(params); next.delete('devis'); next.set('dossier', id); setParams(next) }
  useEffect(() => { try { publishValidatedCommissions(records) } catch { setNotice('Le dossier est conservé. L’ajout au parc n’a pas pu être enregistré dans ce navigateur.') } }, [records])
  const saveRecord = (previous: CommissioningRecord, draft: CommissioningRecord, target?: CommissioningStatus): string | undefined => {
    try {
      const next = advanceCommissioning(previous, draft, target, new Date().toISOString(), workspacePersonName(), canValidate)
      if (next.status === 'Terminée' && next.hasBox && next.boxId.trim() && readWorkspaceSettings().directory.devices.some(device=>device.id===next.boxId && device.installationId && device.installationId!==next.installationId)) return 'Cette box est associée à une autre installation dans le registre des boîtiers.'
      if (next.status === 'Terminée' && next.hasBox && next.boxId.trim() && records.some(item => item.id !== next.id && item.hasBox && item.boxId.trim() === next.boxId.trim())) return 'Cette box est déjà associée à un autre dossier.'
      saveCommissioningUpdate(next)
      setRecords(readCommissions())
      return undefined
    } catch (error) { return error instanceof Error ? error.message : 'Le dossier n’a pas pu être enregistré.' }
  }
  if (selected) return <CommissioningDetailPage key={selected.id} record={selected} canValidate={canValidate} canAssign={workspaceManager(actor)} onBack={closeSelected} onSave={(draft, target) => saveRecord(selected, draft, target)} />
  if (selectedId) return <section className="workspacePage opsPage"><TableEmptyState icon={ClipboardCheck} title="Dossier introuvable" description="Ce dossier n’est pas disponible dans ce navigateur." resetLabel="Retour à la liste" onReset={closeSelected} /></section>
  return <section className="workspacePage opsPage">
    <div className="workspaceHeading opsPageHeading"><div><h1>Mise en service</h1><p>Du devis accepté à une installation contrôlée et validée.</p></div><div className="workspaceActions"><ExportMenu title="Dossiers de mise en service" fileName="mises-en-service" columns={['Dossier', 'Installation', 'Devis', 'Client', 'Responsable', 'Date prévue', 'Statut']} rows={filtered.map(record => [record.id, record.installationId, record.quoteId, record.client, technicianName(commissioningAssignee(record)), formatOperationDate(record.scheduledDate), commissioningStatus(record, today, policy.commissioning.graceDays)])} /></div></div>
    <KpiGrid label="Indicateurs de mise en service"><KpiCard icon={FolderClock} tone="orange" label="À planifier" value={count(['À planifier'])} description="Dossiers à organiser" /><KpiCard icon={UsersRound} tone="blue" label="Planifiées" value={count(['Planifiée'])} description="Rendez-vous à venir ou aujourd’hui" /><KpiCard icon={CalendarClock} tone="amber" label="En retard" value={count(['En retard'])} description="Date prévue dépassée" /><KpiCard icon={Rocket} tone="green" label="Terminées" value={count(['Terminée'])} description="Installations confirmées" /></KpiGrid>
    {notice && <div className="opsNotice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Masquer le message"><X size={15} /></button></div>}
    <section className="opsListPanel"><div className="opsListHeading"><div><h2>Tous les dossiers <span>({records.length})</span></h2><small className="opsDemoLabel">Données de démonstration</small></div><div className="opsListTools"><OperationsSearch value={query} onChange={setQuery} placeholder="Rechercher un dossier, un client…" /><FilterPopover title="Filtrer les mises en service" value={{ technician, zone }} defaults={{ technician: 'Tous', zone: 'Toutes' }} onApply={draft => { setTechnician(draft.technician); setZone(draft.zone) }} activeCount={Number(technician !== 'Tous') + Number(zone !== 'Toutes')}>{(draft, setDraft) => <><label>Responsable<Select value={draft.technician} onChange={event => setDraft(current => ({ ...current, technician: event.target.value }))}><option value="Tous">Tous les responsables</option><option value="">Non affecté</option>{team.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</Select></label><label>Zone<Select value={draft.zone} onChange={event => setDraft(current => ({ ...current, zone: event.target.value }))}><option value="Toutes">Toutes les zones</option>{[...new Set(records.map(record => record.zone))].sort().map(item => <option key={item}>{item}</option>)}</Select></label></>}</FilterPopover></div></div>
      <FilterTabs label="Statut de mise en service" value={status} onChange={setStatus} options={['Tous', ...commissioningStatuses].map(item => ({value:item,label:item,count:item==='Tous'?records.length:records.filter(record=>commissioningStatus(record, today, policy.commissioning.graceDays)===item).length}))} />
      <div className="opsTableScroll"><DataTable className="opsTable" aria-label="Dossiers de mise en service"><thead><tr><th>Dossier / Installation</th><th>Client</th><th>Responsable</th><th>Date prévue</th><th>Avancement</th><th><span className="opsSrOnly">Actions</span></th></tr></thead><tbody>{filtered.slice((page - 1) * 6, page * 6).map(record => <tr className="commissioningRow" key={record.id} tabIndex={0} aria-label={"Ouvrir " + record.id + " · " + record.client} onClick={event => { if (!(event.target as HTMLElement).closest('button,a,input,select')) openRecord(record.id) }} onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openRecord(record.id) } }}><td><button type="button" className="opsIdentity" onClick={() => openRecord(record.id)}>{record.id}</button><small>{record.installationId} · {record.zone}</small></td><td><b>{record.client}</b><small>{record.phone}</small></td><td><span className="opsPerson"><span className={'opsAvatar ' + (!commissioningAssignee(record) ? 'unassigned' : '')}>{commissioningAssignee(record) ? technicianName(commissioningAssignee(record)).split(' ').map(name => name[0]).join('') : <UsersRound size={15} />}</span>{technicianName(commissioningAssignee(record))}</span></td><td><span className="opsDate"><CalendarClock size={14} />{formatOperationDate(record.scheduledDate)}</span></td><td><OperationsBadge text={commissioningStatus(record, today, policy.commissioning.graceDays)} /></td><td><button className="opsRowAction" type="button" onClick={() => openRecord(record.id)} aria-label={`Ouvrir ${record.id}`}><ArrowRight size={17} /></button></td></tr>)}</tbody></DataTable></div>
      {filtered.length === 0 && <TableEmptyState icon={ClipboardCheck} title="Aucun dossier trouvé" description="Modifiez les filtres. Pour créer un dossier, ouvrez un devis accepté et cliquez sur Créer le dossier." onReset={() => {setQuery('');setStatus('Tous');setTechnician('Tous');setZone('Toutes')}} />}
      <OperationsPagination count={filtered.length} page={Math.min(page, Math.max(1, Math.ceil(filtered.length / 6)))} pageSize={6} onChange={setPage} noun="dossiers" />
    </section><p className="opsPageFoot"><CircleCheck size={15} />Un dossier par devis accepté.<Link to="/devis">Voir les devis<ArrowRight size={14} /></Link></p>
    {creationQuoteId && !creationQuote && <Drawer title="Devis accepté requis" subtitle="Création de mise en service" onClose={closeCreation}><div className="opsDrawerBody"><p>Ce devis n’est pas accepté ou n’est plus disponible. Ouvrez un devis accepté pour créer son dossier de mise en service.</p><Link className="button secondary" to="/devis">Voir les devis</Link></div></Drawer>}
    {creationQuote && <CommissioningCreate quote={creationQuote} onClose={closeCreation} onCreate={(quote, assigned, date) => {
      const accepted = getAcceptedQuotes().find(item => item.id === quote.id)
      if (!accepted) return 'Ce devis doit être accepté avant de créer le dossier.'
      try {
        const record = createCommissioningFromAcceptedQuote(accepted, records, { at: new Date().toISOString(), author: workspacePersonName(), hasBox: readWorkspaceSettings().commissioning.defaultHasBox, technicianId: assigned, scheduledDate: date })
        record.shopId = quoteShop(accepted)
        if (actor?.role === 'sales') record.assigneeId = actor.id
        if (!records.some(item => item.quoteId === accepted.id)) record.id = nextDocumentReference('commissioning', records.map(r => r.id), undefined, record.shopId)
        const saved = createCommission(record)
        const visible = readCommissions()
        setRecords(visible)
        closeCreation()
        if (visible.some(item => item.id === saved.id)) openRecord(saved.id)
        setNotice(saved.id === record.id ? 'Dossier ouvert depuis le devis accepté.' : 'Ce devis est déjà associé à un dossier dans votre organisation.')
        return
      } catch (error) { return error instanceof Error ? error.message : 'Le dossier n’a pas pu être créé.' }
    }} />}


  </section>
}
