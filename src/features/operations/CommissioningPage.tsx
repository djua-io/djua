import { workspaceActor, workspacePersonName } from '../access/workspace'
import { useOrganizationFilters } from '../access/operational-filters'
import { commissioningCreationDate } from '../../domain/operational-filters'
import { demoTechnicianIdentity, workspaceManager } from '../../domain/workspace-access'
import { quoteShop } from '../quotes/data'
import { nextDocumentReference } from '../settings/data'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarClock, CircleCheck, ClipboardCheck, FileText, Plus, UsersRound, X } from 'lucide-react'
import { advanceCommissioning, createCommissioningFromAcceptedQuote, createCommissioningFromKit, commissioningInstallers, commissioningScheduleError, commissioningStatus, commissioningStatuses, type CommissioningPlanning, type CommissioningRecord, type CommissioningStatus } from '../../domain/commissioning'
import { kitSaleReference } from '../../domain/kits'
import { useCommissioningDate } from './useCommissioningDate'
import { activatableRow, Button, DataTable, PhoneLink, CreationPage, ExportMenu, FilterPopover, FilterTabs, Select, TableEmptyState } from '../../shared/ui'
import { getAcceptedQuotes } from '../quotes'
import { readCommissioningSettings, readWorkspaceSettings } from '../settings/data'
import { readKitSales, useKitSales } from '../kits/data'
import { readFieldTeam, technicianName } from './field-team'
import { formatOperationDate } from './operations-data'
import { commissioningAssignee, createCommission, publishValidatedCommissions, readCommissions, saveCommissioningUpdate } from './operations-repository'
import { CommissioningDetailPage } from './CommissioningDetailPage'
import { OperationsBadge, OperationsPagination, OperationsSearch } from './OperationsUI'
import { CommissioningKpis } from './OperationKpis'
import { CommissioningCreate, type CommissioningSource } from './CommissioningCreate'
import { commissioningTeamName } from './CommissioningTeamFields'

function KitCommissioningCreate({ actorId, ...props }: { actorId: string } & Pick<Parameters<typeof CommissioningCreate>[0], 'onCreate' | 'onClose' | 'today'>) {
  const { sales, error } = useKitSales(actorId)
  return <CommissioningCreate {...props} sales={sales} kitError={error} canAssign />
}

export function CommissioningPage({ canValidate = false }: { canValidate?: boolean }) {
  const actor = workspaceActor(), team = readFieldTeam()
  const policy = readWorkspaceSettings()
  const commissioning = readCommissioningSettings(policy.commissioning)
  const graceDays = (shopId?: string) => commissioning(shopId).graceDays
  const today = useCommissioningDate()
  const [params, setParams] = useSearchParams()
  const [records, setRecords] = useState<CommissioningRecord[]>(readCommissions)
  const creationQuoteId = params.get('devis') || ''
  const creatingKit = params.get('nouveau') === 'kit'
  const canManage = workspaceManager(actor)
  const creationQuote = (actor?.role === 'technician' ? [] : getAcceptedQuotes()).find(quote => quote.id === creationQuoteId)
  const selectedId = params.get('dossier') || ''
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('Tous')
  const [technician, setTechnician] = useState('Tous')
  const [zone, setZone] = useState('Toutes')
  const [page, setPage] = useState(1)
  const scope = useOrganizationFilters(policy, 'Période basée sur la date de création du dossier.', () => setPage(1))
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const refresh = () => setRecords(readCommissions())
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])
  useEffect(() => { setPage(1) }, [query, status, technician, zone])
  const scopedRecords = scope.apply(records, record => record.shopId, commissioningCreationDate)
  const filtered = scopedRecords.filter(record => (status === 'Tous' || commissioningStatus(record, today, graceDays) === status) && (technician === 'Tous' || (technician ? commissioningAssignee(record) === technician || commissioningInstallers(record).some(id => demoTechnicianIdentity(id) === technician) : !record.technicianId)) && (zone === 'Toutes' || record.zone === zone) && `${record.id} ${record.installationId} ${record.client} ${record.phone} ${record.address} ${record.quoteId} ${record.kitSubscription ? kitSaleReference(record.kitSubscription.id) : ''}`.toLowerCase().includes(query.toLowerCase()))
  const selected = records.find(record => record.id === selectedId)
  const statuses = scopedRecords.map(record => commissioningStatus(record, today, graceDays))
  const creationParams = () => { const next = new URLSearchParams(params); next.delete('devis'); next.delete('nouveau'); return next }
  const closeCreation = () => setParams(creationParams(), { replace: true })
  const closeSelected = () => { const next = new URLSearchParams(params); next.delete('dossier'); setParams(next) }
  const openRecord = (id: string, replace = false) => { const next = creationParams(); next.set('dossier', id); setParams(next, { replace }) }
  useEffect(() => { try { publishValidatedCommissions(records) } catch { setNotice('Le dossier est conservé. L’ajout au parc n’a pas pu être enregistré dans ce navigateur.') } }, [records])
  const saveRecord = (previous: CommissioningRecord, draft: CommissioningRecord, target?: CommissioningStatus): string | undefined => {
    try {
      if (target === 'Planifiée') {
        const settings = readCommissioningSettings()(previous.shopId)
        const issue = commissioningScheduleError({ scheduledDate: draft.scheduledDate, timeSlot: draft.workflow?.timeSlot || '', installerIds: commissioningInstallers(draft) }, today, settings)
        if (issue) return issue
      }
      const next = advanceCommissioning(previous, draft, target, new Date().toISOString(), workspacePersonName(), canValidate)
      if (next.status === 'Terminée' && next.hasBox && next.boxId.trim() && readWorkspaceSettings().directory.devices.some(device=>device.id===next.boxId && device.installationId && device.installationId!==next.installationId)) return 'Cette box est associée à une autre installation dans le registre des boîtiers.'
      if (next.status === 'Terminée' && next.hasBox && next.boxId.trim() && records.some(item => item.id !== next.id && item.hasBox && item.boxId.trim() === next.boxId.trim())) return 'Cette box est déjà associée à un autre dossier.'
      saveCommissioningUpdate(next)
      setRecords(readCommissions())
      return undefined
    } catch (error) { return error instanceof Error ? error.message : 'Le dossier n’a pas pu être enregistré.' }
  }
  const create = async (source: CommissioningSource, planning: CommissioningPlanning) => {
    const optionsForShop = (shopId: string) => {
      const settings = readCommissioningSettings()(shopId)
      const issue = commissioningScheduleError(planning, today, settings, false)
      if (issue) throw new Error(issue)
      return { ...planning, at: new Date().toISOString(), author: workspacePersonName(), hasBox: settings.defaultHasBox }
    }
    const current = readCommissions()
    let record: CommissioningRecord
    if ('quote' in source) {
      const accepted = getAcceptedQuotes().find(item => item.id === source.quote.id)
      if (!accepted) throw new Error('Ce devis doit être accepté avant de créer le dossier.')
      const shopId = quoteShop(accepted)
      record = createCommissioningFromAcceptedQuote(accepted, current, optionsForShop(shopId))
      if (!current.some(item => item === record)) {
        record.shopId = shopId
        if (actor?.role === 'sales') record.assigneeId = actor.id
      }
    } else {
      if (!actor || !canManage) throw new Error('Votre profil ne permet pas de créer la mise en service d’un kit.')
      const sale = (await readKitSales(actor.id)).find(item => item.id === source.sale.id)
      if (!sale || sale.cancellation) throw new Error('Cet abonnement ne peut plus être utilisé.')
      record = createCommissioningFromKit(sale, current, { ...optionsForShop(sale.shopId), address: source.address, zone: source.zone })
    }
    if (!current.some(item => item === record)) record.id = nextDocumentReference('commissioning', current.map(item => item.id), undefined, record.shopId)
    const saved = createCommission(record)
    setRecords(readCommissions())
    openRecord(saved.id, true)
  }
  if (creationQuote) return <CommissioningCreate key={creationQuote.id} quote={creationQuote} canAssign={canManage} today={today} onClose={closeCreation} onCreate={create} />
  if (creationQuoteId) return <CreationPage title="Devis accepté requis" backLabel="Retour aux mises en service" onBack={closeCreation}>
    <TableEmptyState icon={FileText} title="Devis indisponible" description="Ouvrez un devis accepté pour créer son dossier de mise en service." />
    <Link className="button secondary" to="/devis">Voir les devis</Link>
  </CreationPage>
  if (creatingKit && actor && canManage) return <KitCommissioningCreate actorId={actor.id} today={today} onClose={closeCreation} onCreate={create} />
  if (selected) return <CommissioningDetailPage key={selected.id} record={selected} canValidate={canValidate} canAssign={workspaceManager(actor)} onBack={closeSelected} onSave={(draft, target) => saveRecord(selected, draft, target)} />
  if (selectedId) return <section className="workspacePage opsPage"><TableEmptyState icon={ClipboardCheck} title="Dossier introuvable" description="Ce dossier n’est pas disponible dans ce navigateur." resetLabel="Retour à la liste" onReset={closeSelected} /></section>
  return <section className="workspacePage opsPage">
    <div className="workspaceHeading opsPageHeading"><div><h1>Mise en service</h1><p>Planifiez les installations issues d’un devis accepté ou d’un abonnement à un kit.</p></div><div className="workspaceActions"><ExportMenu title="Dossiers de mise en service" fileName="mises-en-service" columns={['Dossier', 'Installation', 'Source', 'Client', 'Installateurs', 'Date prévue', 'Créneau', 'Statut']} rows={filtered.map(record => [record.id, record.installationId, record.kitSubscription ? kitSaleReference(record.kitSubscription.id) : record.quoteId, record.client, commissioningTeamName(commissioningInstallers(record)), formatOperationDate(record.scheduledDate), record.workflow?.timeSlot || '', commissioningStatus(record, today, graceDays)])} />{actor?.role === 'shop-admin' && <Button onClick={() => { const next = creationParams(); next.set('nouveau', 'kit'); setParams(next) }}><Plus size={17} />Nouvelle mise en service</Button>}</div></div>
    {scope.controls}
    <CommissioningKpis statuses={statuses} />
    {notice && <div className="opsNotice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Masquer le message"><X size={15} /></button></div>}
    <section className="opsListPanel"><div className="opsListHeading"><div><h2>Tous les dossiers <span>({scopedRecords.length})</span></h2><small className="opsDemoLabel">Données de démonstration</small></div><div className="opsListTools"><OperationsSearch value={query} onChange={setQuery} placeholder="Rechercher un dossier, un client…" /><FilterPopover title="Filtrer les mises en service" value={{ technician, zone }} defaults={{ technician: 'Tous', zone: 'Toutes' }} onApply={draft => { setTechnician(draft.technician); setZone(draft.zone) }} activeCount={Number(technician !== 'Tous') + Number(zone !== 'Toutes')}>{(draft, setDraft) => <><label>Responsable<Select value={draft.technician} onChange={event => setDraft(current => ({ ...current, technician: event.target.value }))}><option value="Tous">Tous les responsables</option><option value="">Non affecté</option>{team.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</Select></label><label>Zone<Select value={draft.zone} onChange={event => setDraft(current => ({ ...current, zone: event.target.value }))}><option value="Toutes">Toutes les zones</option>{[...new Set(records.map(record => record.zone))].sort().map(item => <option key={item}>{item}</option>)}</Select></label></>}</FilterPopover></div></div>
      <FilterTabs label="Statut de mise en service" value={status} onChange={setStatus} options={(['Tous', ...commissioningStatuses] as const).map(item => ({value:item,label:item,count:item==='Tous'?statuses.length:statuses.filter(value=>value===item).length}))} />
      <div className="opsTableScroll"><DataTable className="opsTable" aria-label="Dossiers de mise en service"><thead><tr><th>Dossier / Installation</th><th>Client</th><th>Installateurs</th><th>Date prévue</th><th>Avancement</th><th><span className="opsSrOnly">Actions</span></th></tr></thead><tbody>{filtered.slice((page - 1) * 6, page * 6).map(record => <tr key={record.id} aria-label={`Ouvrir ${record.id} · ${record.client}`} {...activatableRow(() => openRecord(record.id))}><td><button type="button" className="opsIdentity" onClick={() => openRecord(record.id)}>{record.id}</button><small>{record.installationId} · {record.zone}</small></td><td><b>{record.client}</b>{record.phone && <small><PhoneLink phone={record.phone} /></small>}</td><td><span className="opsPerson"><span className={'opsAvatar ' + (!record.technicianId ? 'unassigned' : '')}>{record.technicianId ? technicianName(record.technicianId).split(' ').map(name => name[0]).join('') : <UsersRound size={15} />}</span>{commissioningTeamName(commissioningInstallers(record))}</span></td><td><span className="opsDate"><CalendarClock size={14} />{formatOperationDate(record.scheduledDate)}</span>{record.workflow?.timeSlot && <small>{record.workflow.timeSlot}</small>}</td><td><OperationsBadge text={commissioningStatus(record, today, graceDays)} /></td><td><button className="opsRowAction" type="button" onClick={() => openRecord(record.id)} aria-label={`Ouvrir ${record.id}`}><ArrowRight size={17} /></button></td></tr>)}</tbody></DataTable></div>
      {filtered.length === 0 && <TableEmptyState icon={ClipboardCheck} title="Aucun dossier trouvé" description="Modifiez les filtres ou créez un dossier depuis un kit ou un devis accepté." onReset={() => {setQuery('');setStatus('Tous');setTechnician('Tous');setZone('Toutes');scope.reset()}} />}
      <OperationsPagination count={filtered.length} page={Math.min(page, Math.max(1, Math.ceil(filtered.length / 6)))} pageSize={6} onChange={setPage} noun="dossiers" />
    </section><p className="opsPageFoot"><CircleCheck size={15} />Un dossier par devis accepté ou abonnement.<Link to="/devis">Voir les devis<ArrowRight size={14} /></Link></p>



  </section>
}
