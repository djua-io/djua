import { Fragment, useState } from 'react'
import { Check, ClipboardCheck } from 'lucide-react'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { electricityConnections } from '../../domain/sizing-electricity'
import { sizingReviewReasons, technicalEquipmentKinds, technicalEquipmentLabels, technicalReviewChecks, type TechnicalEquipmentKind, type TechnicalReviewInput } from '../../domain/sizing-technical'
import { Button, DetailCard, Input, Select } from '../../shared/ui'
import { requestConfiguredQuoteReview, submitConfiguredQuoteReview } from './configured-quotes'
import { technicalCatalogueOptions } from './technical-equipment'
import './quote-technical-review.css'

export function QuoteTechnicalReview({ quote, technician, onChange }: { quote: QuoteDirectoryEntry; technician: boolean; onChange: (quote: QuoteDirectoryEntry) => void }) {
  const technical = quote.technical
  const review = quote.technicalReview
  if (!technical) return null
  const reasons = sizingReviewReasons(technical)
  return <DetailCard title="Revue technique" meta={<ClipboardCheck size={20} />}>
    <div className="quoteReview">
      <strong>{review?.state === 'approved' ? 'Validée' : review?.state === 'changes' ? 'Corrections demandées' : review ? 'En attente d’un technicien' : 'Facultative pour ce projet'}</strong>
      {reasons.length > 0 && <ul>{reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
      {technical.backup && <p>{technical.backup.hours} h de secours prévues pour {technical.backup.loads.join(', ')}.</p>}
      {(technician || review) && <dl className="detailFacts">
        <dt>Raccordement déclaré</dt><dd>{technical.electricity.connected === 'no' ? 'Hors réseau' : electricityConnections[technical.electricity.connection || 'unknown']}</dd>
        {technical.panelLocation && <><dt>Emplacement</dt><dd>{[technical.panelLocation, technical.roofType].filter(Boolean).join(' · ')}</dd></>}
        {technical.availableArea > 0 && <><dt>Surface déclarée</dt><dd>{technical.availableArea} m²</dd></>}
        {technical.electricalDistance && <><dt>Distance au tableau</dt><dd>{technical.electricalDistance} m</dd></>}
        {technical.accessNotes && <><dt>Accès au site</dt><dd>{technical.accessNotes}</dd></>}
      </dl>}
      {review?.author && <p>{review.author}{review.at && ' · ' + new Date(review.at).toLocaleDateString('fr-FR')}</p>}
      {review?.notes && <p className="quoteReviewNotes">{review.notes}</p>}
      {review?.checks && review.state === 'approved' && <dl className="detailFacts">
        {review.checks.solarSource && <><dt>Ressource solaire</dt><dd>{review.checks.solarHours} h/j · {review.checks.solarSource}</dd><dt>Surface utile</dt><dd>{review.checks.availableArea} m²</dd></>}
        <dt>Onduleur validé</dt><dd>{review.checks.inverterContinuousKva} kVA en continu · {review.checks.inverterSurgeKva} kVA en pointe</dd>
        <dt>Phase vérifiée</dt><dd>{electricityConnections[review.checks.phase || 'unknown']}</dd>
        {review.checks.batteryUsablePercent > 0 && <><dt>Batterie</dt><dd>{review.checks.batteryUsablePercent} % utilisables · rendement {review.checks.dischargeEfficiencyPercent} %</dd></>}
        {Object.entries(review.checks.equipment).map(([kind, equipment]) => equipment && <Fragment key={kind}>
          <dt>{technicalEquipmentLabels[kind as TechnicalEquipmentKind]}</dt><dd>{equipment.name} · stock vérifié {equipment.stock}</dd>
        </Fragment>)}
      </dl>}
      {quote.status === 'Brouillon' && technician && review?.state === 'pending' && <ReviewEditor key={quote.updatedAt} quote={quote} onChange={onChange} />}
      {quote.status === 'Brouillon' && !technician && (!review || review.state === 'changes') && <RequestReview quote={quote} onChange={onChange} />}
    </div>
  </DetailCard>
}

function RequestReview({ quote, onChange }: { quote: QuoteDirectoryEntry; onChange: (quote: QuoteDirectoryEntry) => void }) {
  const [error, setError] = useState('')
  return <div className="quoteReview">
    {error && <p role="alert" className="configurationError">{error}</p>}
    <div><Button secondary type="button" onClick={() => {
      try { onChange(requestConfiguredQuoteReview(quote.id)) }
      catch (cause) { setError(cause instanceof Error ? cause.message : 'Demande impossible.') }
    }}>{quote.technicalReview ? 'Renvoyer pour validation' : 'Demander une revue technique'}</Button></div>
  </div>
}

function ReviewEditor({ quote, onChange }: { quote: QuoteDirectoryEntry; onChange: (quote: QuoteDirectoryEntry) => void }) {
  const technical = quote.technical!
  const kinds = technicalEquipmentKinds(technical.solution)
  const catalogue = technicalCatalogueOptions()
  const noEquipment = kinds.some(kind => !catalogue(kind).length)
  const [error, setError] = useState('')
  const [review, setReview] = useState<TechnicalReviewInput>(() => ({
    equipment: Object.fromEntries(kinds.map(kind => {
      const item = quote.items?.find(line => line.kind === kind)
      return [kind, { name: item?.catalogueProduct ?? '', quantity: item?.quantity ?? 1, stock: 0 }]
    })),
    solarHours: technical.seasonalSolar?.hours ?? 0, solarSource: technical.seasonalSolar?.source ?? '',
    panelArea: 0, availableArea: technical.availableArea, inverterContinuousKva: 0, inverterContinuousKw: 0, inverterSurgeKva: 0, phase: '',
    loadSurgeKva: (technical.backup?.surgeVa ?? 0) / 1000, batteryUsablePercent: 0,
    dischargeEfficiencyPercent: 0, checked: [], notes: '',
  }))
  const update = <K extends keyof TechnicalReviewInput>(key: K, value: TechnicalReviewInput[K]) => {
    setReview(current => ({ ...current, [key]: value })); setError('')
  }
  const updateEquipment = (kind: TechnicalEquipmentKind, patch: Partial<NonNullable<TechnicalReviewInput['equipment'][TechnicalEquipmentKind]>>) => {
    update('equipment', { ...review.equipment, [kind]: { name: '', quantity: 1, stock: 0, ...review.equipment[kind], ...patch } })
  }
  const submit = (approve: boolean) => {
    try { onChange(submitConfiguredQuoteReview(quote.id, quote.updatedAt, review, approve)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.') }
  }
  return <div className="quoteReview">
    <h3>Équipements et stock confirmé</h3>
    {noEquipment && <p className="detailCardNote">Il manque une référence active et tarifée pour ce projet. Demandez à l’organisation de compléter le catalogue.</p>}
    {kinds.map(kind => {
      const item = review.equipment[kind]!
      return <fieldset className="quoteReviewEquipment" key={kind}>
        <legend>{technicalEquipmentLabels[kind]}</legend>
        <label>Modèle <Select value={item.name} onChange={event => updateEquipment(kind, { name: event.target.value, stock: 0 })}><option value="">Choisir dans le catalogue</option>
          {catalogue(kind).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select></label>
        <label>Quantité <Input type="number" min={1} step={1} disabled={kind === 'inverter'} value={item.quantity || ''} onChange={event => updateEquipment(kind, { quantity: Number(event.target.value) })} /></label>
        <label>Stock vérifié <Input type="number" min={0} step={1} value={item.stock || ''} onChange={event => updateEquipment(kind, { stock: Number(event.target.value) })} /></label>
      </fieldset>
    })}
    {kinds.includes('panels') && <div className="configurationFields">
      <ReviewNumber label="Heures solaires du mois de référence" value={review.solarHours} onChange={value => update('solarHours', value)} />
      <label>Mois et source des données<Input placeholder="Ex. juillet · Global Solar Atlas" value={review.solarSource} onChange={event => update('solarSource', event.target.value)} /></label>
      <ReviewNumber label="Emprise d’un panneau avec dégagement (m²)" value={review.panelArea} onChange={value => update('panelArea', value)} />
      <ReviewNumber label="Surface utile vérifiée (m²)" value={review.availableArea} onChange={value => update('availableArea', value)} />
    </div>}
    <div className="configurationFields">
      <ReviewNumber label="Puissance continue vérifiée de l’onduleur (kVA)" value={review.inverterContinuousKva} onChange={value => update('inverterContinuousKva', value)} />
      <ReviewNumber label="Puissance active continue (kW)" value={review.inverterContinuousKw} onChange={value => update('inverterContinuousKw', value)} />
      <label>Phase vérifiée<Select value={review.phase} onChange={event => update('phase', event.target.value as TechnicalReviewInput['phase'])}>
        <option value="">Sélectionner</option><option value="single">{electricityConnections.single}</option><option value="three">{electricityConnections.three}</option>
      </Select></label>
      <ReviewNumber label="Puissance de pointe disponible (kVA)" value={review.inverterSurgeKva} onChange={value => update('inverterSurgeKva', value)} />
      <ReviewNumber label="Puissance de démarrage requise (kVA)" value={review.loadSurgeKva} showZero onChange={value => update('loadSurgeKva', value)} />
      {kinds.includes('battery') && <>
        <ReviewNumber label="Part utilisable de la batterie (%)" value={review.batteryUsablePercent} onChange={value => update('batteryUsablePercent', value)} />
        <ReviewNumber label="Rendement batterie vers appareils (%)" value={review.dischargeEfficiencyPercent} onChange={value => update('dischargeEfficiencyPercent', value)} />
      </>}
    </div>
    <p className="detailCardNote">Besoin continu estimé de {technical.requiredInverterKva} kVA{technical.batteryReserveKwh > 0 && ' · Réserve utile requise de ' + technical.batteryReserveKwh.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' kWh'}.</p>
    <fieldset className="quoteReviewChecks"><legend>Contrôles avant validation</legend>
      {technicalReviewChecks(technical).map(check => <label key={check.id}><Input type="checkbox" checked={review.checked.includes(check.id)} onChange={event => update('checked', event.target.checked ? [...review.checked, check.id] : review.checked.filter(id => id !== check.id))} />{check.label}</label>)}
    </fieldset>
    <label className="quoteReviewComment">Conclusions et corrections<textarea rows={3} value={review.notes} onChange={event => update('notes', event.target.value)} /></label>
    {error && <p role="alert" className="configurationError">{error}</p>}
    <div className="configurationInlineActions">
      <Button secondary type="button" onClick={() => submit(false)}>Demander des corrections</Button>
      <Button type="button" disabled={noEquipment} onClick={() => submit(true)}><Check size={16} />Valider le devis technique</Button>
    </div>
  </div>
}

function ReviewNumber({ label, value, onChange, showZero = false }: { label: string; value: number; onChange: (value: number) => void; showZero?: boolean }) {
  return <label>{label}<Input type="number" min={0} step="any" value={showZero ? value : value || ''} onChange={event => onChange(Number(event.target.value))} /></label>
}
