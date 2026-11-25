import {ConfiguredDocumentExport} from '../settings/documents'
import {useWorkspaceSettings} from '../settings/preferences'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CircleCheck, Phone } from 'lucide-react'
import { commissioningStatus, normalizeCommissioningRecord, type CommissioningRecord, type CommissioningStatus, type CommissioningWorkflow } from '../../domain/commissioning'
import { Button, ChoiceGroup, DetailLayout, Drawer, FilterTabs, PersonAvatar, SchedulePanel, Select } from '../../shared/ui'
import { quoteRecords, QuoteContextCards, QuoteDetails } from '../quotes'
import { ClientContactBlock } from '../client-contact'
import { scheduledDateError } from '../../domain/client-contact'
import { commissioningAddressDetails, type CommissioningAddressDetails } from '../../domain/commissioning-address'
import { readFieldTeam, technicianName } from './field-team'
import { OperationsBadge } from './OperationsUI'
import { CommissioningAddressFields } from './CommissioningAddressFields'
import { useCommissioningDate } from './useCommissioningDate'
import { CommissioningCompletionDialog } from './CommissioningCompletionDialog'
import { CommissioningFollowup } from './CommissioningFollowup'
import './commissioning-detail.css'

export function CommissioningDetailPage({ record, canValidate, canAssign, onBack, onSave }: { record: CommissioningRecord; canValidate: boolean; canAssign: boolean; onBack: () => void; onSave: (draft: CommissioningRecord, target?: CommissioningStatus) => string | undefined }) {
  const policy = useWorkspaceSettings()
  const today = useCommissioningDate()
  const status = commissioningStatus(record, today, policy.commissioning.graceDays)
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
  const team = readFieldTeam(record.shopId)
  const installer = team.find(person => person.id === draft.technicianId)
  const locked = record.status === 'Terminée'
  const quote = record.acceptedQuote || quoteRecords[record.quoteId]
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
  const planVisit = () => {
    const issue = scheduledDateError(draft.scheduledDate, today)
    if (issue || !draft.technicianId) { setError(issue || 'Affectez un installateur pour planifier le passage.'); return }
    if (!workflow.timeSlot) { setError('Choisissez un créneau pour planifier le passage.'); return }
    if (!policy.commissioning.workingDays.includes(new Date(draft.scheduledDate + 'T12:00:00Z').getUTCDay())) { setError('Choisissez un jour de rendez-vous autorisé par l’organisation.'); return }
    if (!policy.commissioning.slots.includes(workflow.timeSlot)) { setError('Choisissez un créneau actuellement proposé.'); return }
    save('Planifiée')
  }
  const advance = () => { setError(''); setConfirmOpen(true) }
  const planningPanel = planning && !locked ? <SchedulePanel
    title={record.status === 'À planifier' ? 'Planifier l’installation' : 'Replanifier l’installation'}
    prompt={'Quand souhaitez-vous intervenir chez ' + record.client + ' ?'}
    today={today}
    isDateDisabled={date=>!policy.commissioning.workingDays.includes(new Date(date+'T12:00:00Z').getUTCDay())}
    date={draft.scheduledDate} onDateChange={date => update('scheduledDate', date)}
    submitLabel={record.status === 'Planifiée' ? 'Enregistrer la planification' : 'Planifier l’installation'}
    onSubmit={planVisit} error={error}
    context={<><section className="commissionInstallerBlock" aria-label="Affectation de l’installateur"><div className="scheduleContextTitle"><PersonAvatar key={draft.technicianId} name={installer?.name || ''} src={installer?.photo || undefined} /><div><h2>Installateur</h2><p>{installer?.name || technicianName(draft.technicianId)}{installer && <><br />{installer.available ? 'Disponible' : 'Disponibilité à confirmer'}</>}</p></div></div>
        <label className="scheduleField">Affecter un installateur<Select disabled={!canAssign} value={draft.technicianId} onChange={event => update('technicianId', event.target.value)}><option value="">Sélectionner un installateur</option>{team.filter(person => person.skills.includes('installation')).map(person => <option key={person.id} value={person.id}>{person.name}{person.available ? '' : ' · Disponibilité à confirmer'}</option>)}</Select></label>
      </section>
      <section ref={contactBlock} className="commissionContactBlock" aria-label="Coordonnées du client"><ClientContactBlock client={contactClient} />
        {addressFields}
        <label className="scheduleNote">Note (facultatif)<textarea rows={3} value={workflow.planningNote || ''} onChange={event => updateWorkflow({ planningNote: event.target.value })} /></label>
      </section>
      <Button secondary type="button" onClick={() => { setPlanning(false); setError(''); setDraft(normalizeCommissioningRecord(record)) }}>Annuler</Button>
    </>}
  ><ChoiceGroup label="Créneau" value={workflow.timeSlot} onChange={timeSlot => updateWorkflow({ timeSlot })} options={policy.commissioning.slots.map(value => ({ value, label: value }))} /></SchedulePanel> : null
  const quotePanel = <><QuoteContextCards quote={quote} reference={record.quoteId} client={record.client} kit={record.kit} showTotal={false} />{locked&&<section className="card detailCard"><div className="detailCardBody"><ConfiguredDocumentExport kind="commissioning" reference={record.id} data={{client:[['Client',record.client,record.phone]],address:[['Installation',record.zone,record.address]],system:[['Système',record.kit,record.boxId]],salesRepresentative:[['Installateur',installer?.name||'Non renseigné','']],dates:[['Fin',workflow.validatedAt||'',workflow.validatedBy||'']]}}/></div></section>}</>
  return <section ref={page} className="workspacePage commissioningDetailPage"><button type="button" className="commissionBack" onClick={onBack}><ArrowLeft size={17} />Retour aux mises en service</button>
    <form onSubmit={event => { event.preventDefault(); if (planning) planVisit(); else save() }}>
      <div className="commissionDetailHeading"><div><div><h1>Installation {record.installationId}</h1><OperationsBadge text={status} /></div><p>{record.client} · {record.zone} · Devis {record.quoteId}</p></div><div className="commissionHeaderActions"><Button secondary type="button" onClick={openContact}><Phone size={16} />Contacter le client</Button>{locked && <Link className="button" to={'/installations/' + record.installationId}>Voir dans le parc<ArrowRight size={17} /></Link>}</div></div>
      <FilterTabs label="Vues du dossier de mise en service" value={tab} onChange={setTab} options={[{ value: 'overview', label: 'Vue d’ensemble' }, { value: 'system', label: 'Devis & système' }]} />
      {error && <p className="commissionAlert commissionAlert--error" role="alert" tabIndex={-1} ref={alert}>{error}</p>}{notice && <p className="commissionAlert commissionAlert--success" role="status"><CircleCheck size={18} />{notice}</p>}
      {dirty && <p className="commissionUnsaved">Modifications non enregistrées</p>}
      <DetailLayout sidebarLabel="Devis et commercial d’origine" sidebar={quotePanel}>
      {tab === 'overview' && <>
        {!planning && <CommissioningFollowup record={record} today={today} canValidate={canValidate} onEdit={() => setPlanning(true)} onAdvance={advance} />}
        {planning && planningPanel}
      </>}
      {tab === 'system' && <QuoteDetails quote={quote} reference={record.quoteId} client={record.client} />}
      </DetailLayout>
      {dirty && !locked && !confirmOpen && <div className="commissionSaveBar"><p>Enregistrez les informations avant de quitter le dossier.</p><Button secondary type="button" onClick={() => { setDraft(normalizeCommissioningRecord(record)); setError(''); setNotice('') }}>Annuler les modifications</Button><Button type="submit">{planning ? 'Enregistrer la planification' : 'Enregistrer'}</Button></div>}
    </form>
    {contactOpen && <Drawer title="Contacter le client" subtitle={record.installationId} onClose={() => setContactOpen(false)}><div className="commissionContactDrawer"><ClientContactBlock client={contactClient} /></div></Drawer>}
    {confirmOpen && canValidate && <CommissioningCompletionDialog record={record} onClose={() => setConfirmOpen(false)} onConfirm={() => save('Terminée', { ...draft, workflow: { ...workflow, finalConfirmed: true } })} />}


  </section>
}
