import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Battery, CalendarClock, Check, CircleCheck, CirclePause, ClipboardCheck, FileText, Info, MapPin, Pencil, Phone, Radio, Sun, UserRound, Wrench, Zap } from 'lucide-react'
import { commissioningChecks, commissioningPreparationChecks, commissioningSiteChecks, commissioningTransitionError, nextCommissioningStatus, normalizeCommissioningRecord, type CommissioningRecord, type CommissioningStatus, type CommissioningWorkflow, type CommissioningReadings } from '../../domain/commissioning'
import { Button, Card, DetailLayout, ExportMenu, FilterTabs, Input, Modal, Select } from '../../shared/ui'
import { quoteRecords } from '../quotes'
import { fieldTeam, technicianName } from './field-team'
import { formatOperationDate } from './operations-data'
import { OperationsBadge, OperationsEvidence, OperationsHistory } from './OperationsUI'
import './commissioning-detail.css'

const stages = ['Devis accepté', 'À planifier', 'Planifiée', 'En cours', 'Installée', 'Mise en service', 'Validée'] as const
const actionLabels: Partial<Record<CommissioningStatus, string>> = { 'À planifier': 'Planifier l’installation', Planifiée: 'Démarrer l’installation', 'En cours': 'Marquer comme installée', Installée: 'Lancer la mise en service', 'Mise en service': 'Valider la mise en service', 'En attente': 'Reprendre l’étape' }
const readingDefaults = (): CommissioningReadings => ({ source: 'manual', production: '', battery: '', consumption: '', observedAt: '', communicationConfirmed: false, gpsConfirmed: false })
const localObservationTime = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16) }
const toggleItem = (items: string[], id: string) => items.includes(id) ? items.filter(value => value !== id) : [...items, id]
function DetailCard({ title, meta, children, className = '' }: { title: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return <Card className={'commissionDetailCard ' + className}><div className="commissionCardHeading"><h2>{title}</h2>{meta}</div><div className="commissionCardBody">{children}</div></Card>
}
function Checklist({ items, value, onChange, locked = false }: { items: readonly { id: string; label: string }[]; value: string[]; onChange: (id: string) => void; locked?: boolean }) {
  return <div className="commissionChecklist">{items.map(item => <label key={item.id}><Input type="checkbox" disabled={locked} checked={value.includes(item.id)} onChange={() => onChange(item.id)} /><span>{item.label}</span></label>)}</div>
}
function CommissioningProgress({ record }: { record: ReturnType<typeof normalizeCommissioningRecord> }) {
  const stage = record.status === 'En attente' ? record.workflow.resumeStatus || 'En cours' : record.status
  const current = stages.indexOf(stage)
  return <Card className="commissionProgress"><ol aria-label="Avancement de la mise en service">{stages.map((label, index) => <li key={label} className={index < current || record.status === 'Validée' ? 'complete' : index === current ? 'current' : ''} aria-current={index === current ? 'step' : undefined}><span>{index < current ? <Check size={16} /> : index + 1}</span><small>{label}</small></li>)}</ol></Card>
}

export function CommissioningDetailPage({ record, canValidate, onBack, onSave }: { record: CommissioningRecord; canValidate: boolean; onBack: () => void; onSave: (draft: CommissioningRecord, target?: CommissioningStatus) => string | undefined }) {
  const [draft, setDraft] = useState(() => normalizeCommissioningRecord(record))
  const [tab, setTab] = useState('overview')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [planning, setPlanning] = useState(record.status === 'À planifier' || record.status === 'En attente')
  const [holdOpen, setHoldOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const page = useRef<HTMLElement>(null)
  const alert = useRef<HTMLParagraphElement>(null)
  const workflow = draft.workflow
  const locked = record.status === 'Validée'
  const next = nextCommissioningStatus(record.status, workflow.resumeStatus)
  const quote = quoteRecords[record.quoteId]
  const dirty = JSON.stringify(draft) !== JSON.stringify(normalizeCommissioningRecord(record))
  const latest = record.history[record.history.length - 1]
  useEffect(() => { setDraft(normalizeCommissioningRecord(record)) }, [record])
  useEffect(() => { document.querySelector('main')?.scrollTo(0, 0); window.scrollTo(0, 0) }, [record.id])
  useEffect(() => { if (error) { alert.current?.focus(); alert.current?.scrollIntoView({ block: 'center' }) } }, [error])
  useEffect(() => {
    if (!holdOpen && !confirmOpen) return
    const previous = document.activeElement as HTMLElement | null
    const dialog = page.current?.querySelector<HTMLElement>('[role="dialog"]')
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href]') || [])
    focusable()[0]?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setHoldOpen(false); setConfirmOpen(false) }
      if (event.key !== 'Tab') return
      const items = focusable(), first = items[0], last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown); previous?.focus() }
  }, [holdOpen, confirmOpen])
  const update = <K extends keyof CommissioningRecord>(key: K, value: CommissioningRecord[K]) => { setDraft(current => ({ ...current, [key]: value, workflow: { ...current.workflow, finalConfirmed: false } })); setError(''); setNotice('') }
  const updateWorkflow = (patch: Partial<CommissioningWorkflow>) => { setDraft(current => ({ ...current, workflow: { ...current.workflow, finalConfirmed: false, ...patch } })); setError(''); setNotice('') }
  const updateReadings = (patch: Partial<CommissioningReadings>) => updateWorkflow({ readings: { ...(workflow.readings || readingDefaults()), ...(Object.keys(patch).some(key => ['production', 'battery', 'consumption', 'observedAt'].includes(key)) ? { source: 'manual' as const } : {}), ...patch } })
  const save = (target?: CommissioningStatus) => {
    const issue = onSave(draft, target)
    setError(issue || '')
    if (!issue) { setNotice(target ? `Étape enregistrée : ${target}.` : 'Modifications enregistrées.'); setHoldOpen(false); setConfirmOpen(false); setPlanning((target || record.status) === 'En attente') }
  }
  const advance = () => {
    if (!next) return
    const issue = commissioningTransitionError({ ...draft, status: record.status }, next, canValidate)
    if (issue) { setError(issue); setTab('overview'); return }
    if (next === 'Validée') setConfirmOpen(true)
    else save(next)
  }
  const planningPanel = <DetailCard title={record.status === 'En attente' ? 'Replanifier le passage' : 'Détails de la planification'} meta={!planning && !locked && <Button secondary type="button" onClick={() => setPlanning(true)}><Pencil size={15} />Modifier</Button>}>
    {planning && !locked ? <div className="commissionFields"><label>Date d’installation<Input type="date" value={draft.scheduledDate} onInput={event => update('scheduledDate', event.currentTarget.value)} /></label><label>Créneau<Select value={workflow.timeSlot} onChange={event => updateWorkflow({ timeSlot: event.target.value })}><option value="">À convenir avec le client</option><option>08:00 – 12:00</option><option>12:00 – 16:00</option><option>16:00 – 18:00</option></Select></label><label className="commissionFull">Installateur<Select value={draft.technicianId} onChange={event => update('technicianId', event.target.value)}><option value="">Sélectionner un installateur</option>{fieldTeam.filter(person => person.skills.includes('installation')).map(person => <option key={person.id} value={person.id}>{person.name}{person.available ? '' : ' · Disponibilité à confirmer'}</option>)}</Select></label></div> : <><div className="commissionSchedule"><span><small>Date prévue</small><b>{formatOperationDate(record.scheduledDate)}</b></span><span><small>Créneau</small><b>{workflow.timeSlot || 'À convenir'}</b></span></div><div className="commissionPerson"><UserRound size={24} /><span><b>{technicianName(record.technicianId)}</b><small>Installateur responsable</small></span></div></>}
    {record.status === 'En attente' && <Button type="button" onClick={() => save('Planifiée')}><CalendarClock size={16} />Replanifier l’installation</Button>}
  </DetailCard>
  const controlsPanel = <DetailCard title="Contrôles avant mise en service" meta={<span>{draft.checks.length}/{commissioningChecks.length}</span>}><Checklist locked={locked} items={commissioningChecks} value={draft.checks} onChange={id => update('checks', toggleItem(draft.checks, id))} /><div className="commissionFields"><label>Latitude<Input disabled={locked} type="number" step="any" min={-90} max={90} value={draft.latitude} onChange={event => update('latitude', event.target.value)} /></label><label>Longitude<Input disabled={locked} type="number" step="any" min={-180} max={180} value={draft.longitude} onChange={event => update('longitude', event.target.value)} /></label></div><label className="commissionInlineCheck"><Input disabled={locked} type="checkbox" checked={draft.hasBox} onChange={event => update('hasBox', event.target.checked)} /><span>Installation équipée d’une box IoT</span></label>{draft.hasBox && <label>Identifiant de la box<Input disabled={locked} value={draft.boxId} placeholder="DJB-01224" onChange={event => update('boxId', event.target.value)} /></label>}<p className="commissionHint">Saisissez l’identifiant relevé sur la box. La lecture QR et le connecteur matériel ne sont pas reliés dans cette démonstration.</p></DetailCard>
  const observations = <DetailCard title="Observations de l’équipe"><label>Compte rendu de pose<textarea disabled={locked} rows={4} value={draft.note} onChange={event => update('note', event.target.value)} placeholder="Travaux réalisés, contrôles et points à suivre…" /></label>{!locked && <Button secondary type="submit">Enregistrer les modifications</Button>}</DetailCard>
  const documents = <DetailCard title="Documents et photos" meta={<span>{draft.evidence.length} fichier(s)</span>}><div className="commissionPhotos">{draft.evidence.filter(file => file.dataUrl.startsWith('data:image/')).map(file => <a key={file.id} href={file.dataUrl} download={file.name}><img src={file.dataUrl} alt={file.name} /></a>)}</div><OperationsEvidence readOnly={locked} value={draft.evidence} onChange={value => update('evidence', value)} />{!locked && dirty && <p className="commissionHint">Enregistrez pour conserver les justificatifs dans le dossier.</p>}</DetailCard>
  const readings = workflow.readings
  const receivedPanel = <DetailCard title="Relevés de mise en service" meta={readings && <span>{readings.source === 'demo' ? 'Démonstration' : 'Saisie manuelle'}</span>}>
    <p className="commissionHint">Aucun flux IoT en direct. Saisissez les relevés observés sur le terrain ou chargez un exemple explicitement simulé.</p>
    {!locked && <><div className="commissionFields">{([['production', 'Production solaire (W)'], ['battery', 'Batterie (V)'], ['consumption', 'Consommation (W)']] as const).map(([key, label]) => <label key={key}>{label}<Input type="number" min={0} step="any" value={readings?.[key] || ''} onChange={event => updateReadings({ [key]: event.target.value })} /></label>)}<label>Date du relevé<Input type="datetime-local" value={readings?.observedAt || ''} onInput={event => updateReadings({ observedAt: event.currentTarget.value })} /></label></div><Button secondary type="button" onClick={() => updateWorkflow({ readings: { source: 'demo', production: '358', battery: '25.4', consumption: '774', observedAt: localObservationTime(), communicationConfirmed: true, gpsConfirmed: true } })}>Charger un exemple de mesures</Button></>}
    {locked && readings && <div className="commissionSystem">{[['Production', readings.production + ' W'], ['Batterie', readings.battery + ' V'], ['Consommation', readings.consumption + ' W']].map(([label, value]) => <div key={label}><small>{label}</small><b>{value}</b></div>)}</div>}
    {draft.hasBox ? <div className="commissionChecklist"><label><Input disabled={locked} type="checkbox" checked={readings?.communicationConfirmed || false} onChange={event => updateReadings({ communicationConfirmed: event.target.checked })} /><span>Réception des mesures de la box vérifiée</span></label><label><Input disabled={locked} type="checkbox" checked={readings?.gpsConfirmed || false} onChange={event => updateReadings({ gpsConfirmed: event.target.checked })} /><span>Position GPS reçue et référence vérifiée</span></label></div> : <p className="commissionHint">Installation sans box : la validation s’appuie sur les tests de fonctionnement et les contrôles manuels.</p>}
  </DetailCard>
  const stepText: Record<string, [string, string]> = {
    'À planifier': ['Planifier l’installation', 'Choisissez une date et un installateur, puis confirmez le passage avec le client.'],
    Planifiée: ['Préparer l’intervention sur site', 'Confirmez le matériel, le client et l’accès au site avant de démarrer.'],
    'En cours': ['Terminer la pose', 'Complétez les tâches de terrain et le compte rendu avant de confirmer l’installation.'],
    Installée: ['Mettre le système en service', 'Vérifiez les quatre contrôles, la position et l’identifiant de la box si elle est présente.'],
    'Mise en service': ['Vérifier la mise en service', 'Contrôlez les relevés, puis faites confirmer la validation finale par un responsable.'],
    Validée: ['Suivre l’installation', 'Le dossier est conservé et l’installation peut être consultée dans le parc solaire.'],
    'En attente': ['Lever le blocage', 'Complétez le motif et replanifiez le passage, ou reprenez l’étape interrompue.'],
  }
  const nextPanel = <DetailCard title={record.status === 'En attente' ? 'Reprendre l’installation' : 'Prochaine étape'} className="commissionNextCard"><div className="commissionNextIntro"><span>{locked ? <CircleCheck size={27} /> : <ClipboardCheck size={27} />}</span><div><h3>{stepText[record.status][0]}</h3><p>{stepText[record.status][1]}</p></div></div>
          {record.status === 'Mise en service' && <><label className="commissionInlineCheck"><Input type="checkbox" disabled={!canValidate} checked={workflow.finalConfirmed} onChange={event => updateWorkflow({ finalConfirmed: event.target.checked })} /><span>Confirmation finale du responsable</span></label>{!canValidate && <p className="commissionHint">Un responsable de shop ou un administrateur doit confirmer la validation finale.</p>}</>}
          {locked ? <Link className="button" to={'/installations/' + record.installationId}>Voir dans le parc<ArrowRight size={17} /></Link> : next && <Button type="button" disabled={record.status === 'Mise en service' && !canValidate} onClick={advance}>{actionLabels[record.status]}<ArrowRight size={17} /></Button>}
          {record.status === 'Planifiée' && <Button secondary type="button" onClick={() => setPlanning(true)}><Pencil size={15} />Modifier la planification</Button>}
          <p className="commissionHint"><Info size={15} />Chaque enregistrement conserve une trace dans l’historique.</p>
        </DetailCard>
  const activityPanel = <DetailCard title="Activité récente"><OperationsHistory entries={record.history.slice(-3)} /><Button secondary type="button" onClick={() => setTab('history')}>Voir tout l’historique</Button></DetailCard>
  return <section ref={page} className="workspacePage commissioningDetailPage"><button type="button" className="commissionBack" onClick={onBack}><ArrowLeft size={17} />Retour aux mises en service</button>
    <form onSubmit={event => { event.preventDefault(); save() }}>
      <div className="commissionDetailHeading"><div><div><h1>Installation {record.installationId}</h1><OperationsBadge text={record.status} /></div><p>{record.client} · {record.zone} · Devis {record.quoteId}</p></div><div className="commissionHeaderActions">{record.phone && <a className="button secondary" href={'tel:' + record.phone.replace(/[^\d+]/g, '')}><Phone size={16} />Contacter le client</a>}{!locked && <Button secondary type="submit" disabled={!dirty}>Enregistrer</Button>}{locked ? <Link className="button" to={'/installations/' + record.installationId}>Voir dans le parc<ArrowRight size={17} /></Link> : next && <Button type="button" disabled={record.status === 'Mise en service' && !canValidate} onClick={advance}>{actionLabels[record.status]}<ArrowRight size={17} /></Button>}{!locked && record.status !== 'En attente' && <Button secondary type="button" onClick={() => setHoldOpen(true)}><CirclePause size={16} />Mettre en attente</Button>}</div></div>
      <Card className="commissionMeta">{[['Étape actuelle', record.status], ['Zone d’intervention', record.zone], ['Installateur', technicianName(record.technicianId)], ['Dernière activité', latest ? formatOperationDate(latest.at) : 'Non renseignée']].map(([label, value]) => <div key={label}><small>{label}</small><b>{value}</b></div>)}</Card>
      <FilterTabs label="Vues du dossier de mise en service" value={tab} onChange={setTab} options={[{ value: 'overview', label: 'Vue d’ensemble' }, { value: 'system', label: 'Devis & système' }, { value: 'documents', label: 'Documents' }, { value: 'history', label: 'Historique' }]} />
      <CommissioningProgress record={draft} />
      {error && <p className="commissionAlert commissionAlert--error" role="alert" tabIndex={-1} ref={alert}>{error}</p>}{notice && <p className="commissionAlert commissionAlert--success" role="status"><CircleCheck size={18} />{notice}</p>}
      {dirty && <p className="commissionUnsaved">Modifications non enregistrées</p>}
      {record.status === 'En attente' && <div className="commissionAlert"><CirclePause size={22} /><span><b>Installation temporairement bloquée</b><small>{record.holdReason || 'Motif à préciser'}</small></span></div>}
      {locked && <div className="commissionAlert commissionAlert--success"><CircleCheck size={22} /><span><b>Mise en service validée</b><small>Le dossier est en lecture seule. Les données de suivi initial conservent leur source manuelle ou de démonstration.</small></span></div>}
      <DetailLayout sidebarLabel="Actions et suivi de la mise en service" sidebar={<>{nextPanel}{tab !== 'history' && activityPanel}</>}>
      {tab === 'overview' && <>
        {['À planifier', 'Planifiée', 'En attente'].includes(record.status) && planningPanel}
        {record.status === 'En cours' && <DetailCard title="Progression sur site" meta={<span>{workflow.site.length}/{commissioningSiteChecks.length} tâches</span>}><div className="commissionPerson"><Wrench size={24} /><span><b>{technicianName(record.technicianId)}</b><small>Équipe sur le terrain</small></span></div><progress aria-label="Avancement de la pose" max={commissioningSiteChecks.length} value={workflow.site.length} /><Checklist items={commissioningSiteChecks} value={workflow.site} onChange={id => { const site = toggleItem(workflow.site, id); const complete = commissioningSiteChecks.every(item => site.includes(item.id)); setDraft(current => ({ ...current, checks: complete ? [...new Set([...current.checks, 'equipment'])] : current.checks.filter(check => check !== 'equipment'), workflow: { ...current.workflow, site, finalConfirmed: false } })); setError('') }} /></DetailCard>}
        {record.status === 'Installée' && controlsPanel}
        {record.status === 'Mise en service' && receivedPanel}
        {locked && <DetailCard title="Résumé de validation"><dl className="commissionData"><dt>Dossier</dt><dd>{record.id}</dd><dt>Validée par</dt><dd>{workflow.validatedBy || 'Non renseigné dans l’historique'}</dd><dt>Date de validation</dt><dd>{workflow.validatedAt ? new Date(workflow.validatedAt).toLocaleString('fr-FR') : 'Non renseignée'}</dd><dt>Box</dt><dd>{record.hasBox ? record.boxId : 'Sans box IoT'}</dd></dl></DetailCard>}

        {['À planifier', 'Planifiée'].includes(record.status) && <DetailCard title="À préparer avant l’installation" meta={<span>{workflow.preparation.length + Number(!!draft.technicianId)}/4</span>}><label className="commissionInlineCheck"><Input type="checkbox" disabled checked={!!draft.technicianId} /><span>Installateur affecté</span></label><Checklist items={commissioningPreparationChecks} value={workflow.preparation} onChange={id => updateWorkflow({ preparation: toggleItem(workflow.preparation, id) })} /></DetailCard>}
        {record.status === 'En attente' && <DetailCard title="Motif de l’attente"><label>Catégorie<Select value={workflow.holdCategory} onChange={event => updateWorkflow({ holdCategory: event.target.value })}><option value="">Sélectionner un motif</option><option>Matériel indisponible</option><option>Client indisponible</option><option>Accès au site</option><option>Problème technique</option><option>Autre</option></Select></label><label>Motif<textarea rows={3} value={draft.holdReason} onChange={event => update('holdReason', event.target.value)} /></label><p className="commissionHint">Étape interrompue : {workflow.resumeStatus || 'En cours'}. Les tâches réalisées sont conservées.</p></DetailCard>}
        {record.status === 'En attente' && workflow.site.length > 0 && <DetailCard title="Éléments déjà réalisés" meta={<span>{workflow.site.length}/{commissioningSiteChecks.length}</span>}><Checklist locked items={commissioningSiteChecks} value={workflow.site} onChange={() => {}} /></DetailCard>}
        {record.status === 'En cours' && observations}
        {['Installée', 'Validée'].includes(record.status) && documents}
        
      </>}
      {tab === 'system' && <><DetailCard title="Client et devis d’origine"><div className="commissionPerson"><UserRound size={24} /><span><b>{record.client}</b><small>{record.address}</small></span></div><dl className="commissionData"><dt>Référence du devis</dt><dd>{quote ? <Link to={'/devis/' + record.quoteId}>{record.quoteId}</Link> : record.quoteId}</dd><dt>Kit retenu</dt><dd>{record.kit}</dd>{quote && <><dt>Montant du devis</dt><dd>{quote.amount.toLocaleString('fr-FR')} $</dd><dt>Paiement</dt><dd>{quote.payment}</dd></>}</dl>{!quote && <p className="commissionHint">Le document commercial d’origine n’est pas chargé dans cette démonstration.</p>}</DetailCard><DetailCard title="Système à installer"><label>Kit validé<Input disabled={locked} value={draft.kit} onChange={event => update('kit', event.target.value)} /></label><div className="commissionSystem">{[{ label: 'Champ solaire', icon: Sun }, { label: 'Batterie', icon: Battery }, { label: 'Onduleur', icon: Zap }].map(({ label, icon: Icon }, index) => <div key={label}><Icon size={24} /><b>{record.kit.split('·')[index]?.trim() || 'Non renseigné'}</b><small>{label}</small></div>)}</div></DetailCard>{controlsPanel}{observations}</>}
      {tab === 'documents' && <>{documents}<DetailCard title="Rapport du dossier"><p className="commissionHint">Le rapport contient les informations enregistrées, les contrôles et leur historique. Enregistrez les modifications avant l’export.</p><ExportMenu title={'Rapport de mise en service · ' + record.installationId} fileName={'mise-en-service-' + record.id} columns={['Rubrique', 'Information']} rows={[
        ['Dossier', record.id], ['Installation', record.installationId], ['Client', record.client], ['Devis', record.quoteId], ['Statut', record.status], ['Installateur', technicianName(record.technicianId)], ['Date prévue', record.scheduledDate], ['Kit', record.kit], ['GPS', record.latitude + ', ' + record.longitude], ['Box', record.hasBox ? record.boxId : 'Sans box'], ['Contrôles', record.checks.join(', ')], ['Compte rendu', record.note], ['Source des relevés', workflow.readings?.source || 'Aucun relevé'], ...record.history.map(entry => [entry.at, entry.author + ' · ' + entry.action]),
      ]} /></DetailCard></>}
      {tab === 'history' && <DetailCard title="Historique du dossier"><OperationsHistory entries={record.history} /></DetailCard>}
      </DetailLayout>
      {dirty && !locked && <div className="commissionSaveBar"><p>Enregistrez les informations avant de quitter le dossier.</p><Button secondary type="button" onClick={() => { setDraft(normalizeCommissioningRecord(record)); setError(''); setNotice('') }}>Annuler les modifications</Button><Button type="submit">Enregistrer</Button></div>}
    </form>
    {holdOpen && <Modal onRequestClose={() => setHoldOpen(false)}><div className="commissionConfirm" role="dialog" aria-modal="true" aria-label="Mettre l’installation en attente"><h2>Mettre l’installation en attente</h2><p>Les tâches et justificatifs déjà enregistrés sont conservés.</p><label>Motif de l’attente<textarea autoFocus rows={3} value={draft.holdReason} onChange={event => update('holdReason', event.target.value)} /></label>{error && <p role="alert">{error}</p>}<div><Button secondary onClick={() => setHoldOpen(false)}>Annuler</Button><Button disabled={!draft.holdReason.trim()} onClick={() => save('En attente')}>Confirmer la mise en attente</Button></div></div></Modal>}
    {confirmOpen && <Modal onRequestClose={() => setConfirmOpen(false)}><div className="commissionConfirm" role="dialog" aria-modal="true" aria-label="Confirmer la mise en service"><h2>Confirmer la validation finale</h2><p>{record.client} · {record.installationId}</p><p>Le dossier deviendra en lecture seule et l’installation sera ajoutée au parc solaire. La source des relevés sera conservée.</p>{error && <p role="alert">{error}</p>}<div><Button secondary onClick={() => setConfirmOpen(false)}>Revenir aux contrôles</Button><Button onClick={() => save('Validée')}><Check size={17} />Confirmer la validation</Button></div></div></Modal>}
  </section>
}
