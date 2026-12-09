import { Fragment, useState, type ReactNode } from 'react'
import { Check, ClipboardCheck, FileText, Ruler, Sun, Zap } from 'lucide-react'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { electricityConnections } from '../../domain/sizing-electricity'
import { sizingReviewReasons, technicalEquipmentKinds, technicalEquipmentLabels, technicalReviewChecks, type TechnicalEquipmentKind, type TechnicalReviewInput } from '../../domain/sizing-technical'
import { Button, DetailCard, Input, Select } from '../../shared/ui'
import { useCitySolarResource } from '../solar-resource'
import { requestConfiguredQuoteReview, submitConfiguredQuoteReview } from './configured-quotes'
import { catalogueReviewFacts, reviewWithCatalogueFacts, technicalCatalogueOptions } from './technical-equipment'
import './quote-technical-review.css'

export function QuoteTechnicalReview({ quote, technician, canRequestReview, onChange }: {
  quote: QuoteDirectoryEntry; technician: boolean; canRequestReview: boolean; onChange: (quote: QuoteDirectoryEntry) => void
}) {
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
        {review.checks.solarSource && <><dt>Ressource solaire</dt><dd>{quantity(review.checks.solarHours, 'h/j')} · {review.checks.solarSource}</dd><dt>Surface utile</dt><dd>{quantity(review.checks.availableArea, 'm²')}</dd></>}
        <dt>Onduleur validé</dt><dd>{quantity(review.checks.inverterContinuousKva, 'kVA en continu')}{review.checks.inverterSurgeKva > 0 && ' · ' + quantity(review.checks.inverterSurgeKva, technical.solution === 'solar' ? 'kVA maximum réseau' : 'kVA en pointe secours')}</dd>
        <dt>Phase vérifiée</dt><dd>{electricityConnections[review.checks.phase || 'unknown']}</dd>
        {review.checks.batteryUsablePercent > 0 && <><dt>Batterie</dt><dd>{review.checks.batteryUsablePercent} % utilisables · rendement {review.checks.dischargeEfficiencyPercent} %</dd></>}
        {Object.entries(review.checks.equipment).map(([kind, equipment]) => equipment && <Fragment key={kind}>
          <dt>{technicalEquipmentLabels[kind as TechnicalEquipmentKind]}</dt><dd>{equipment.name} · stock vérifié {equipment.stock}</dd>
        </Fragment>)}
      </dl>}
      {quote.status === 'Brouillon' && technician && review?.state === 'pending' && <ReviewEditor key={quote.updatedAt} quote={quote} onChange={onChange} />}
      {quote.status === 'Brouillon' && canRequestReview && (!review || review.state === 'changes') && <RequestReview quote={quote} onChange={onChange} />}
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
  const usesPanels = kinds.includes('panels')
  const city = quote.siteAddress?.city || quote.city
  const { resource, loading } = useCitySolarResource(usesPanels && technical.seasonalSolar?.provider !== 'nasa-power' ? city : '')
  const solar = technical.seasonalSolar?.provider === 'nasa-power' ? technical.seasonalSolar : resource ?? technical.seasonalSolar
  const [error, setError] = useState('')
  const [review, setReview] = useState<TechnicalReviewInput>(() => ({
    equipment: Object.fromEntries(kinds.map(kind => {
      const item = quote.items?.find(line => line.kind === kind)
      return [kind, { name: item?.catalogueProduct ?? '', quantity: item?.quantity ?? 1, stock: 0 }]
    })),
    solarHours: technical.seasonalSolar?.hours ?? 0, solarSource: technical.seasonalSolar?.source ?? '',
    panelArea: 0, availableArea: technical.availableArea, inverterContinuousKva: 0, inverterContinuousKw: 0, inverterSurgeKva: 0, phase: '',
    loadSurgeKva: technical.startup?.kva ?? (technical.backup?.surgeVa ?? 0) / 1000, batteryUsablePercent: 0,
    dischargeEfficiencyPercent: 0, checked: [], notes: '',
  }))
  const facts = catalogueReviewFacts(technical, review)
  const verified = reviewWithCatalogueFacts(technical, {
    ...review, solarHours: solar?.hours ?? review.solarHours, solarSource: solar?.source ?? review.solarSource,
  }, facts)
  const panelSelected = Boolean(review.equipment.panels?.name)
  const inverterSelected = Boolean(review.equipment.inverter?.name)
  const needsStartup = technical.startup?.needsVerification ?? Boolean(technical.backup?.motorLoad)
  const phaseMismatch = Boolean(facts.inverterPhase && review.phase && facts.inverterPhase !== review.phase)
  const update = <K extends keyof TechnicalReviewInput>(key: K, value: TechnicalReviewInput[K]) => {
    setReview(current => ({ ...current, [key]: value })); setError('')
  }
  const updateEquipment = (kind: TechnicalEquipmentKind, patch: Partial<NonNullable<TechnicalReviewInput['equipment'][TechnicalEquipmentKind]>>) => {
    setReview(current => ({
      ...current,
      ...(patch.name !== undefined && kind === 'panels' ? { panelArea: 0 } : {}),
      ...(patch.name !== undefined && kind === 'inverter' ? { inverterContinuousKw: 0, inverterSurgeKva: 0 } : {}),
      equipment: { ...current.equipment, [kind]: { name: '', quantity: 1, stock: 0, ...current.equipment[kind], ...patch } },
    }))
    setError('')
  }
  const submit = (approve: boolean) => {
    try { onChange(submitConfiguredQuoteReview(quote.id, quote.updatedAt, verified, approve)) }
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
    <div className="quoteReviewFacts">
      {usesPanels && <ReviewFact icon={<Sun size={18} />} label="Ressource solaire" value={solar ? quantity(solar.hours, 'h/j') : loading ? 'Recherche en cours…' : 'Source à confirmer'} detail={solar?.source} />}
      {usesPanels && <ReviewFact icon={<Ruler size={18} />} label="Surface des panneaux" value={verified.panelArea ? quantity(verified.panelArea * (review.equipment.panels?.quantity ?? 1), 'm²') : panelSelected ? 'Dimensions à confirmer' : 'Choisir un modèle'} detail={facts.panelArea ? quantity(facts.panelArea, 'm² par module') + ' · ' + facts.panelSource : undefined} />}
      <ReviewFact icon={<Zap size={18} />} label="Besoin estimé" value={quantity(technical.requiredInverterKva, 'kVA')} detail={technical.requiredInverterKw ? quantity(technical.requiredInverterKw, 'kW en fonctionnement') : 'Dimensionnement des appareils'} />
      <ReviewFact icon={<Zap size={18} />} label="Démarrage des appareils" value={verified.loadSurgeKva ? quantity(verified.loadSurgeKva, 'kVA') : needsStartup ? 'À vérifier' : 'Aucun appel renseigné'} detail={technical.startup?.kva || technical.backup?.surgeVa ? 'Repris du dimensionnement' : undefined} />
    </div>
    {inverterSelected && <div className="quoteReviewRatings">
      <h3>Puissance de l’onduleur retenu</h3>
      <dl>
        <div><dt>Apparente continue</dt><dd>{quantity(verified.inverterContinuousKva, 'kVA')}</dd></div>
        <div><dt>Active continue</dt><dd>{verified.inverterContinuousKw ? quantity(verified.inverterContinuousKw, 'kW') : 'À confirmer'}</dd></div>
        <div><dt>{technical.solution === 'solar' ? 'Maximum réseau' : 'Pointe en secours'}</dt><dd>{verified.inverterSurgeKva ? quantity(verified.inverterSurgeKva, 'kVA') : 'Non renseignée'}</dd></div>
      </dl>
      {facts.inverterSource && <small>{facts.inverterSource}</small>}
    </div>}
    <div className="configurationFields">
      {usesPanels && <ReviewNumber label="Surface utile vérifiée (m²)" value={review.availableArea} onChange={value => update('availableArea', value)} />}
      <label>Phase vérifiée<Select value={review.phase} onChange={event => update('phase', event.target.value as TechnicalReviewInput['phase'])}>
        <option value="">Sélectionner</option><option value="single">{electricityConnections.single}</option><option value="three">{electricityConnections.three}</option>
      </Select></label>
      {kinds.includes('battery') && <>
        <ReviewNumber label="Part utilisable de la batterie (%)" value={review.batteryUsablePercent} onChange={value => update('batteryUsablePercent', value)} />
        <ReviewNumber label="Rendement batterie vers appareils (%)" value={review.dischargeEfficiencyPercent} onChange={value => update('dischargeEfficiencyPercent', value)} />
      </>}
    </div>
    {phaseMismatch && <p className="configurationError" role="status">Le modèle sélectionné ne correspond pas à la phase vérifiée.</p>}
    {technical.batteryReserveKwh > 0 && <p className="detailCardNote">Réserve utile requise de {quantity(technical.batteryReserveKwh, 'kWh')}.</p>}
    <details className="quoteReviewFallback">
      <summary>Compléter les données de la fiche ou du site</summary>
      <div className="configurationFields">
        {usesPanels && !solar && !loading && <>
          <ReviewNumber label="Heures solaires équivalentes (h/j)" value={review.solarHours} onChange={value => update('solarHours', value)} />
          <label>Mois et source des données<Input value={review.solarSource} onChange={event => update('solarSource', event.target.value)} /></label>
        </>}
        {panelSelected && !facts.panelArea && <ReviewNumber label="Surface d’un module (m²)" value={review.panelArea} onChange={value => update('panelArea', value)} />}
        {inverterSelected && !facts.inverterContinuousKw && <ReviewNumber label="Puissance active continue (kW)" value={review.inverterContinuousKw} onChange={value => update('inverterContinuousKw', value)} />}
        {inverterSelected && !facts.inverterSurgeKva && <ReviewNumber label="Puissance apparente de pointe (kVA)" value={review.inverterSurgeKva} onChange={value => update('inverterSurgeKva', value)} />}
        <ReviewNumber label="Appel au démarrage vérifié (kVA)" value={review.loadSurgeKva} onChange={value => update('loadSurgeKva', value)} />
      </div>
    </details>
    <fieldset className="quoteReviewChecks"><legend>Contrôles avant validation</legend>
      {technicalReviewChecks(technical).map(check => <label key={check.id}><input type="checkbox" checked={review.checked.includes(check.id)} onChange={event => update('checked', event.target.checked ? [...review.checked, check.id] : review.checked.filter(id => id !== check.id))} /><span>{check.label}</span></label>)}
    </fieldset>
    <label className="quoteReviewComment"><span><FileText size={18} />Conclusions et corrections</span>
      <textarea rows={4} placeholder="Consignez les constats du site ou les corrections à apporter au devis." value={review.notes} onChange={event => update('notes', event.target.value)} />
    </label>
    {error && <p role="alert" className="configurationError">{error}</p>}
    <div className="configurationInlineActions">
      <Button secondary type="button" onClick={() => submit(false)}>Demander des corrections</Button>
      <Button type="button" disabled={noEquipment} onClick={() => submit(true)}><Check size={16} />Valider le devis technique</Button>
    </div>
  </div>
}

const quantity = (value: number, unit: string) => value.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' ' + unit

function ReviewFact({ icon, label, value, detail }: { icon: ReactNode; label: string; value: string; detail?: string }) {
  return <div className="quoteReviewFact"><span aria-hidden="true">{icon}</span><div><small>{label}</small><strong>{value}</strong>{detail && <small>{detail}</small>}</div></div>
}

function ReviewNumber({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label>{label}<Input type="number" min={0} step="any" value={value || ''} onChange={event => onChange(Number(event.target.value))} /></label>
}
