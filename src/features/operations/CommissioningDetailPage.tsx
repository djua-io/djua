import { readCommissioningSettings } from '../settings/data'
import { workspaceActor } from '../access/workspace'
import {ConfiguredDocumentExport} from '../settings/documents'
import {useWorkspaceSettings} from '../settings/preferences'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CircleCheck, Phone } from 'lucide-react'
import { commissioningInstallerFields, commissioningInstallers, commissioningStatus, handoverChecks, handoverResultLabels, normalizeCommissioningRecord, type CommissioningRecord, type CommissioningStatus, type CommissioningWorkflow, type HandoverCheck } from '../../domain/commissioning'
import { kitSaleReference } from '../../domain/kits'
import { Button, ChoiceGroup, DetailCard, DetailLayout, Drawer, FilterTabs, SchedulePanel } from '../../shared/ui'
import { quoteRecords, QuoteContextCards, QuoteDetails } from '../quotes'
import { ClientContactBlock } from '../client-contact'
import { commissioningAddressDetails, type CommissioningAddressDetails } from '../../domain/commissioning-address'
import { OperationsBadge } from './OperationsUI'
import { CommissioningAddressFields } from './CommissioningAddressFields'
import { useCommissioningDate } from './useCommissioningDate'
import { CommissioningCompletionDialog } from './CommissioningCompletionDialog'
import { CommissioningFollowup } from './CommissioningFollowup'
import { CommissioningHandoverCard } from './CommissioningHandoverCard'
import { CommissioningTeamFields, CommissioningTeamSummary, commissioningTeamName } from './CommissioningTeamFields'
import './commissioning-detail.css'

export function CommissioningDetailPage({ record, canValidate, canAssign, onBack, onSave }: { record: CommissioningRecord; canValidate: boolean; canAssign: boolean; onBack: () => void; onSave: (draft: CommissioningRecord, target?: CommissioningStatus) => string | undefined }) {
  const { commissioning } = useWorkspaceSettings()
  const policy = readCommissioningSettings(commissioning)(record.shopId)
  const today = useCommissioningDate()
  const status = commissioningStatus(record, today, policy.graceDays)
  const [draft, setDraft] = useState(() => normalizeCommissioningRecord(record))
  const [tab, setTab] = useState('overview')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [planning, setPlanning] = useState(record.status === 'À planifier')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const page = useRef<HTMLElement>(null)
  const alert = useRef<HTMLParagraphElement>(null)
  const contactBlock = useRef<HTMLDivElement>(null)
  const workflow = draft.workflow
  const installers = commissioningInstallers(draft)
  const locked = record.status === 'Terminée'
  const canRecordHandover = canValidate || workspaceActor()?.role === 'technician'
  const kit = record.kitSubscription
  const quote = kit ? undefined : record.acceptedQuote || quoteRecords[record.quoteId]
  const sourceLabel = kit ? 'Abonnement ' + kitSaleReference(kit.id) : 'Devis ' + record.quoteId
  const dirty = JSON.stringify(draft) !== JSON.stringify(normalizeCommissioningRecord(record))
  const contactClient = { name: record.client, phone: record.phone, email: quote?.email }
  const openContact = () => {
    if (!locked && planning) {
      setTab('overview')
      requestAnimationFrame(() => { contactBlock.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); contactBlock.current?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true }) })
    } else setContactOpen(true)
  }
  useEffect(() => { setDraft(normalizeCommissioningRecord(record)) }, [record])
  useEffect(() => { document.querySelector('main')?.scrollTo(0, 0); window.scrollTo(0, 0) }, [record.id])
  useEffect(() => { if (error) { alert.current?.focus(); alert.current?.scrollIntoView({ block: 'center' }) } }, [error])
  const update = <K extends keyof CommissioningRecord>(key: K, value: CommissioningRecord[K]) => { setDraft(current => ({ ...current, [key]: value, workflow: { ...current.workflow, finalConfirmed: false } })); setError(''); setNotice('') }
  const updateWorkflow = (patch: Partial<CommissioningWorkflow>) => { setDraft(current => ({ ...current, workflow: { ...current.workflow, finalConfirmed: false, ...patch } })); setError(''); setNotice('') }
  const updateAddress = (field: keyof CommissioningAddressDetails, value: string) => {
    setDraft(current => ({ ...current, addressDetails: { ...commissioningAddressDetails(current), [field]: value }, ...(field === 'commune' ? { zone: value } : {}), workflow: { ...current.workflow, finalConfirmed: false } }))
    setError(''); setNotice('')
  }
  const addressFields = <CommissioningAddressFields record={draft} disabled={locked} onChange={updateAddress} onReferenceChange={value => update('address', value)} />
  const save = (target?: CommissioningStatus, candidate: CommissioningRecord = draft) => {
    const issue = onSave(candidate, target)
    setError(issue || '')
    if (!issue) { setNotice(target ? `Étape enregistrée : ${target}.` : 'Modifications enregistrées.'); setConfirmOpen(false); setPlanning(false) }
    return issue
  }
  const planVisit = () => save('Planifiée')
  const advance = () => { setError(''); setConfirmOpen(true) }
  const handoverRows = Object.entries(workflow.handover ?? {}).map(([key, result]) => [handoverChecks[key as HandoverCheck], handoverResultLabels[result.outcome], [result.details, result.author, result.at && new Date(result.at).toLocaleDateString('fr-FR')].filter(Boolean).join(' · ')])
  const planningPanel = planning && !locked ? <SchedulePanel
    title={record.status === 'À planifier' ? 'Planifier l’installation' : 'Replanifier l’installation'}
    prompt={'Quand souhaitez-vous intervenir chez ' + record.client + ' ?'}
    today={today}
    isDateDisabled={date=>!policy.workingDays.includes(new Date(date+'T12:00:00Z').getUTCDay())}
    date={draft.scheduledDate} onDateChange={date => update('scheduledDate', date)}
    submitLabel={record.status === 'Planifiée' ? 'Enregistrer la planification' : 'Planifier l’installation'}
    onSubmit={planVisit} error={error}
    context={<><section className="commissionInstallerBlock" aria-label="Affectation de l’équipe">
        <CommissioningTeamFields shopId={record.shopId} selected={installers} disabled={!canAssign} onChange={ids => {
          setDraft(current => ({ ...current, ...commissioningInstallerFields(ids), workflow: { ...current.workflow, finalConfirmed: false } }))
          setError(''); setNotice('')
        }} />
      </section>
      <section ref={contactBlock} className="commissionContactBlock" aria-label="Coordonnées du client"><ClientContactBlock client={contactClient} />
        {addressFields}
        <label className="scheduleNote">Note (facultatif)<textarea rows={3} value={workflow.planningNote || ''} onChange={event => updateWorkflow({ planningNote: event.target.value })} /></label>
      </section>
      <Button secondary type="button" onClick={() => { setPlanning(false); setError(''); setDraft(normalizeCommissioningRecord(record)) }}>Annuler</Button>
    </>}
  ><ChoiceGroup label="Créneau" value={workflow.timeSlot} onChange={timeSlot => updateWorkflow({ timeSlot })} options={policy.slots.map(value => ({ value, label: value }))} /></SchedulePanel> : null
  const kitPanel = kit && <DetailCard title="Kit souscrit"><div className="opsContextCard"><b>{kit.quantity} × {kit.kitName}</b><span>{kit.sku} · {kitSaleReference(kit.id)}</span><span>{record.client}</span></div></DetailCard>
  const sourcePanel = <>
    {planning && tab === 'overview' && !locked && <DetailCard title="Équipe d’installation"><CommissioningTeamSummary ids={installers} /></DetailCard>}
    {kit ? kitPanel : <QuoteContextCards quote={quote} reference={record.quoteId} client={record.client} kit={record.kit} showTotal={false} />}
    {locked && <section className="card detailCard"><div className="detailCardBody"><ConfiguredDocumentExport kind="commissioning" reference={record.id} data={{client:[['Client',record.client,record.phone]],address:[['Installation',record.zone,record.address]],system:[['Système',record.kit,record.boxId], ...handoverRows],salesRepresentative:[['Installateurs',commissioningTeamName(installers),'']],dates:[['Fin',workflow.validatedAt||'',workflow.validatedBy||'']]}} /></div></section>}
  </>
  return <section ref={page} className="workspacePage commissioningDetailPage"><button type="button" className="commissionBack" onClick={onBack}><ArrowLeft size={17} />Retour aux mises en service</button>
    <form onSubmit={event => { event.preventDefault(); if (tab === 'handover' && !canRecordHandover) return; if (planning && tab === 'overview') planVisit(); else save() }}>
      <div className="commissionDetailHeading"><div><div><h1>Installation {record.installationId}</h1><OperationsBadge text={status} /></div><p>{record.client} · {record.zone} · {sourceLabel}</p></div><div className="commissionHeaderActions"><Button secondary type="button" onClick={openContact}><Phone size={16} />Contacter le client</Button>{locked && <Link className="button" to={'/installations/' + record.installationId}>Voir dans le parc<ArrowRight size={17} /></Link>}</div></div>
      <FilterTabs label="Vues du dossier de mise en service" value={tab} onChange={setTab} options={[{ value: 'overview', label: 'Vue d’ensemble' }, { value: 'system', label: kit ? 'Kit souscrit' : 'Devis & système' }, { value: 'handover', label: 'Contrôles et essais' }]} />
      {error && <p className="commissionAlert commissionAlert--error" role="alert" tabIndex={-1} ref={alert}>{error}</p>}{notice && <p className="commissionAlert commissionAlert--success" role="status"><CircleCheck size={18} />{notice}</p>}
      {dirty && <p className="commissionUnsaved">Modifications non enregistrées</p>}
      <DetailLayout sidebarLabel="Source du dossier" sidebar={kit && tab === 'system' && !locked ? undefined : sourcePanel}>
      {tab === 'overview' && <>
        {!planning && <CommissioningFollowup record={record} status={status} today={today} canValidate={canValidate} onEdit={() => setPlanning(true)} onAdvance={advance} />}
        {planning && planningPanel}
      </>}
      {tab === 'system' && (kit ? kitPanel : <QuoteDetails quote={quote} reference={record.quoteId} client={record.client} />)}
      {tab === 'handover' && <CommissioningHandoverCard handover={workflow.handover} readOnly={locked || !canRecordHandover} required={record.acceptedQuote?.technicalReview?.state === 'approved'} onChange={handover => updateWorkflow({ handover })} />}
      </DetailLayout>
      {dirty && !locked && !confirmOpen && <div className="commissionSaveBar"><p>Enregistrez les informations avant de quitter le dossier.</p><Button secondary type="button" onClick={() => { setDraft(normalizeCommissioningRecord(record)); setError(''); setNotice('') }}>Annuler les modifications</Button><Button type={tab === 'handover' ? 'button' : 'submit'} onClick={tab === 'handover' ? () => save() : undefined}>{planning && tab === 'overview' ? 'Enregistrer la planification' : 'Enregistrer'}</Button></div>}
    </form>
    {contactOpen && <Drawer title="Contacter le client" subtitle={record.installationId} onClose={() => setContactOpen(false)}><div className="commissionContactDrawer"><ClientContactBlock client={contactClient} /></div></Drawer>}
    {confirmOpen && canValidate && <CommissioningCompletionDialog record={record} onClose={() => setConfirmOpen(false)} onConfirm={() => save('Terminée', { ...draft, workflow: { ...workflow, finalConfirmed: true } })} />}


  </section>
}
