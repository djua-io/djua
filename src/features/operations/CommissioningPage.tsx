import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarClock, CircleCheck, ClipboardCheck, FolderClock, Plus, Rocket, UsersRound, X } from 'lucide-react'
import { advanceCommissioning, commissioningChecks, commissioningStatuses, type CommissioningRecord, type CommissioningStatus } from '../../domain/commissioning'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { Button, DataTable, Drawer, ExportMenu, FilterPopover, FilterTabs, Input, KpiCard, KpiGrid, Select, TableEmptyState } from '../../shared/ui'
import { getAcceptedQuotes } from '../quotes'
import { readWorkspaceSettings } from '../settings'
import { fieldTeam, technicianName } from './field-team'
import { formatOperationDate, historyEntry } from './operations-data'
import { publishValidatedCommissions, readCommissions, saveCommissioningUpdate, saveCommissions } from './operations-repository'
import { CommissioningDetailPage } from './CommissioningDetailPage'
import { OperationsBadge, OperationsPagination, OperationsSearch, OperationsSection } from './OperationsUI'

function CommissioningCreate({ quotes, initialQuote, onClose, onCreate }: { quotes: QuoteDirectoryEntry[]; initialQuote: string; onClose: () => void; onCreate: (quote: QuoteDirectoryEntry, technician: string, date: string) => void }) {
  const [quoteId, setQuoteId] = useState(quotes.some(quote => quote.id === initialQuote) ? initialQuote : quotes[0]?.id || '')
  const [technician, setTechnician] = useState('')
  const [date, setDate] = useState('')
  const quote = quotes.find(item => item.id === quoteId)
  return <Drawer title="Nouveau dossier" subtitle="À partir d’un devis accepté" onClose={onClose}>
    <form className="opsDrawerForm" onSubmit={event => { event.preventDefault(); if (quote) onCreate(quote, technician, date) }}>
      <div className="opsDrawerBody"><OperationsSection title="Devis à installer">
        <label>Devis accepté<Select required value={quoteId} onChange={event => setQuoteId(event.target.value)}><option value="">Sélectionner un devis</option>{quotes.map(item => <option key={item.id} value={item.id}>{item.id} · {item.client}</option>)}</Select></label>
        {quote ? <div className="opsContextCard"><b>{quote.client}</b><span>{quote.address}</span><span>{quote.phone}</span><OperationsBadge text="Accepté" /></div> : <p className="opsHint">Aucun devis accepté disponible. Acceptez d’abord une proposition dans Devis.</p>}
      </OperationsSection><OperationsSection title="Première affectation"><p className="opsHint">Vous pourrez compléter ces informations dans le dossier.</p><label>Installateur<Select value={technician} onChange={event => setTechnician(event.target.value)}><option value="">À affecter</option>{fieldTeam.filter(person => person.skills.includes('installation')).map(person => <option key={person.id} value={person.id}>{person.name}{!person.available ? ' · Indisponible' : ''}</option>)}</Select></label><label>Date d’installation<Input type="date" value={date} onInput={event => setDate(event.currentTarget.value)} /></label></OperationsSection></div>
      <div className="opsDrawerFooter"><Button secondary onClick={onClose}>Annuler</Button><Button disabled={!quote}><Plus size={16} />Créer le dossier</Button></div>
    </form>
  </Drawer>
}

export function CommissioningPage({ canValidate = false }: { canValidate?: boolean }) {
  const [params, setParams] = useSearchParams()
  const [records, setRecords] = useState<CommissioningRecord[]>(readCommissions)
  const [creating, setCreating] = useState(params.has('devis'))
  const selectedId = params.get('dossier') || ''
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('Tous')
  const [technician, setTechnician] = useState('Tous')
  const [zone, setZone] = useState('Toutes')
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState('')
  useEffect(() => { setPage(1) }, [query, status, technician, zone])
  const filtered = records.filter(record => (status === 'Tous' || record.status === status) && (technician === 'Tous' || record.technicianId === technician) && (zone === 'Toutes' || record.zone === zone) && `${record.id} ${record.installationId} ${record.client} ${record.phone} ${record.address} ${record.quoteId}`.toLowerCase().includes(query.toLowerCase()))
  const selected = records.find(record => record.id === selectedId)
  const count = (statuses: CommissioningStatus[]) => records.filter(record => statuses.includes(record.status)).length
  const closeCreation = () => { setCreating(false); if (params.has('devis')) { const next = new URLSearchParams(params); next.delete('devis'); setParams(next, { replace: true }) } }
  const closeSelected = () => { const next = new URLSearchParams(params); next.delete('dossier'); setParams(next) }
  const openRecord = (id: string) => { const next = new URLSearchParams(params); next.delete('devis'); next.set('dossier', id); setParams(next) }
  useEffect(() => { try { publishValidatedCommissions(records) } catch { setNotice('Le dossier est conservé. L’ajout au parc n’a pas pu être enregistré dans ce navigateur.') } }, [records])
  const persist = (next: CommissioningRecord[]) => { try { saveCommissions(next); setRecords(next); return true } catch { setNotice('Enregistrement impossible. Réduisez la taille des justificatifs et réessayez.'); return false } }
  if (selected) return <CommissioningDetailPage key={selected.id} record={selected} canValidate={canValidate} onBack={closeSelected} onSave={(draft, target) => {
    try {
      const next = advanceCommissioning(selected, draft, target, new Date().toISOString(), 'Chris M.', canValidate)
      if (['Mise en service', 'Validée'].includes(next.status) && next.hasBox && records.some(item => item.id !== next.id && item.hasBox && item.boxId.trim() === next.boxId.trim())) return 'Cette box est déjà associée à un autre dossier.'
      setRecords(saveCommissioningUpdate(records, next))
      return undefined
    } catch (error) { return error instanceof Error ? error.message : 'Le dossier n’a pas pu être enregistré.' }
  }} />
  if (selectedId) return <section className="workspacePage opsPage"><TableEmptyState icon={ClipboardCheck} title="Dossier introuvable" description="Ce dossier n’est pas disponible dans ce navigateur." resetLabel="Retour à la liste" onReset={closeSelected} /></section>
  return <section className="workspacePage opsPage">
    <div className="workspaceHeading opsPageHeading"><div><h1>Mise en service</h1><p>Du devis accepté à une installation contrôlée et validée.</p></div><div className="workspaceActions"><ExportMenu title="Dossiers de mise en service" fileName="mises-en-service" columns={['Dossier', 'Installation', 'Devis', 'Client', 'Responsable', 'Date prévue', 'Statut']} rows={filtered.map(record => [record.id, record.installationId, record.quoteId, record.client, technicianName(record.technicianId), formatOperationDate(record.scheduledDate), record.status])} /><Button onClick={() => setCreating(true)}><Plus size={17} />Nouveau dossier</Button></div></div>
    <KpiGrid label="Indicateurs de mise en service"><KpiCard icon={FolderClock} tone="orange" label="À planifier" value={count(['À planifier'])} description="Dossiers à organiser" /><KpiCard icon={UsersRound} tone="blue" label="Sur le terrain" value={count(['Planifiée', 'En cours'])} description="Installations planifiées ou en cours" /><KpiCard icon={ClipboardCheck} tone="amber" label="À valider" value={count(['Installée', 'Mise en service'])} description="Contrôles et validation à terminer" /><KpiCard icon={Rocket} tone="green" label="Validées" value={count(['Validée'])} description="Mises en service confirmées" /></KpiGrid>
    {notice && <div className="opsNotice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Masquer le message"><X size={15} /></button></div>}
    <section className="opsListPanel"><div className="opsListHeading"><div><h2>Tous les dossiers <span>({records.length})</span></h2><small className="opsDemoLabel">Données de démonstration</small></div><div className="opsListTools"><OperationsSearch value={query} onChange={setQuery} placeholder="Rechercher un dossier, un client…" /><FilterPopover title="Filtrer les mises en service" value={{ technician, zone }} defaults={{ technician: 'Tous', zone: 'Toutes' }} onApply={draft => { setTechnician(draft.technician); setZone(draft.zone) }} activeCount={Number(technician !== 'Tous') + Number(zone !== 'Toutes')}>{(draft, setDraft) => <><label>Responsable<Select value={draft.technician} onChange={event => setDraft(current => ({ ...current, technician: event.target.value }))}><option value="Tous">Tous les responsables</option><option value="">Non affecté</option>{fieldTeam.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</Select></label><label>Zone<Select value={draft.zone} onChange={event => setDraft(current => ({ ...current, zone: event.target.value }))}><option value="Toutes">Toutes les zones</option>{[...new Set(records.map(record => record.zone))].sort().map(item => <option key={item}>{item}</option>)}</Select></label></>}</FilterPopover></div></div>
      <FilterTabs label="Statut de mise en service" value={status} onChange={setStatus} options={['Tous', ...commissioningStatuses].map(item => ({value:item,label:item,count:item==='Tous'?records.length:records.filter(record=>record.status===item).length}))} />
      <div className="opsTableScroll"><DataTable className="opsTable" aria-label="Dossiers de mise en service"><thead><tr><th>Dossier / Installation</th><th>Client</th><th>Responsable</th><th>Date prévue</th><th>Avancement</th><th><span className="opsSrOnly">Actions</span></th></tr></thead><tbody>{filtered.slice((page - 1) * 6, page * 6).map(record => <tr className="commissioningRow" key={record.id} tabIndex={0} aria-label={"Ouvrir " + record.id + " · " + record.client} onClick={event => { if (!(event.target as HTMLElement).closest('button,a,input,select')) openRecord(record.id) }} onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openRecord(record.id) } }}><td><button type="button" className="opsIdentity" onClick={() => openRecord(record.id)}>{record.id}</button><small>{record.installationId} · {record.zone}</small></td><td><b>{record.client}</b><small>{record.phone}</small></td><td><span className="opsPerson"><span className={'opsAvatar ' + (!record.technicianId ? 'unassigned' : '')}>{record.technicianId ? technicianName(record.technicianId).split(' ').map(name => name[0]).join('') : <UsersRound size={15} />}</span>{technicianName(record.technicianId)}</span></td><td><span className="opsDate"><CalendarClock size={14} />{formatOperationDate(record.scheduledDate)}</span></td><td><OperationsBadge text={record.status} /><small>{record.status === 'En attente' ? record.holdReason : `${record.checks.length}/${commissioningChecks.length} contrôles effectués`}</small></td><td><button className="opsRowAction" type="button" onClick={() => openRecord(record.id)} aria-label={`Ouvrir ${record.id}`}><ArrowRight size={17} /></button></td></tr>)}</tbody></DataTable></div>
      {filtered.length === 0 && <TableEmptyState icon={ClipboardCheck} title="Aucun dossier trouvé" description="Modifiez les filtres ou créez un dossier depuis un devis accepté." onReset={() => {setQuery('');setStatus('Tous');setTechnician('Tous');setZone('Toutes')}} />}
      <OperationsPagination count={filtered.length} page={Math.min(page, Math.max(1, Math.ceil(filtered.length / 6)))} pageSize={6} onChange={setPage} noun="dossiers" />
    </section><p className="opsPageFoot"><CircleCheck size={15} />Un dossier par devis accepté. Chaque étape reste dans l’historique.<Link to="/devis">Voir les devis<ArrowRight size={14} /></Link></p>
    {creating && <CommissioningCreate quotes={getAcceptedQuotes()} initialQuote={params.get('devis') || ''} onClose={closeCreation} onCreate={(quote, assigned, date) => {
      const existing = records.find(record => record.quoteId === quote.id)
      if (existing) { closeCreation(); openRecord(existing.id); setNotice('Le dossier existant de ce devis a été ouvert.'); return }
      const number = Math.max(124, ...records.map(record => Number(record.id.split('-').pop()))) + 1
      const id = `MES-${new Date().getFullYear()}-${String(number).padStart(5, '0')}`
      const record: CommissioningRecord = { id, quoteId: quote.id, installationId: `INS-${String(1100 + number).padStart(5, '0')}`, client: quote.client, phone: quote.phone, address: quote.address, zone: ['Gombe', 'Ngaliema', 'Limete', 'Kintambo', 'Lemba'].find(item => quote.address.includes(item)) || 'Kinshasa', kit: '2,4 kWc · 5 kWh · 3 kVA', status: assigned && date ? 'Planifiée' : 'À planifier', technicianId: assigned, scheduledDate: date, latitude: '', longitude: '', hasBox: readWorkspaceSettings().commissioning.defaultHasBox, boxId: '', checks: [], note: '', holdReason: '', evidence: [], history: [historyEntry(`Dossier créé depuis le devis accepté ${quote.id}.`)] }
      if (persist([record, ...records])) { closeCreation(); openRecord(id); setNotice('Dossier créé. Complétez la planification et les contrôles de mise en service.') }
    }} />}

  </section>
}
