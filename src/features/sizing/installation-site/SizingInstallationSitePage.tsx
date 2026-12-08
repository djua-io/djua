import { useEffect, useId, useState, type ChangeEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Camera, Check, ImagePlus, MapPin, PlugZap, Ruler, SolarPanel, X } from 'lucide-react'
import { Button, ChoiceGroup, DetailCard, DetailLayout, Page } from '../../../shared/ui'
import { electricityConnections } from '../../../domain/sizing-electricity'
import { readSizingFlow, sizingNeedsPath, sizingRecommendationPath, type SizingFlow } from '../sizing-flow'
import { readSizingElectricity, saveSizingElectricity } from '../electricity/sizing-electricity-draft'
import { shopCities, shopCommunes } from '../../../domain/shop-location'
import { SizingMeasurement } from '../SizingMeasurement'
import { panelLocations, readSizingSite, roofTypes, saveSizingSite, type SizingSiteDraft } from './sizing-site-draft'
import { SizingSiteSummary } from './SizingSiteSummary'
import { prepareSitePhoto, sitePhotoLimit, sitePhotoTypes } from './site-photos'
import roofPanels from './illustrations/roof-panels.png'
import groundPanels from './illustrations/ground-panels.png'
import metalRoof from './illustrations/metal-roof.png'
import concreteRoof from './illustrations/concrete-roof.png'
import tilesRoof from './illustrations/tiles-roof.png'
import otherRoof from './illustrations/other-roof.png'
import shadedPanels from './illustrations/shaded-panels.png'
import clearPanels from './illustrations/clear-panels.png'
import existingEquipment from './illustrations/existing-equipment.png'
import emptySite from './illustrations/empty-site.png'
import singlePhase from './illustrations/single-phase.png'
import threePhase from './illustrations/three-phase.png'
import unknownConnection from './illustrations/unknown-connection.png'
import './sizing-installation-site.css'

type SiteOption<Value extends string> = { value: Value; label: string; image: string }
const saveErrorMessage = 'L’enregistrement du site a échoué. Retirez une photo ou libérez de l’espace dans le navigateur, puis réessayez.'
const gridOptions = [{ value: 'yes', label: 'Oui' }, { value: 'no', label: 'Non' }]
const connectionOptions = [
  { value: 'single', label: electricityConnections.single, image: singlePhase },
  { value: 'three', label: electricityConnections.three, image: threePhase },
  { value: 'unknown', label: electricityConnections.unknown, image: unknownConnection },
] satisfies SiteOption<keyof typeof electricityConnections>[]

const locations = [
  { value: 'roof', label: panelLocations.roof, image: roofPanels },
  { value: 'ground', label: panelLocations.ground, image: groundPanels },
] satisfies SiteOption<SizingSiteDraft['panelLocation']>[]

const roofs = [
  { value: 'metal', label: roofTypes.metal, image: metalRoof },
  { value: 'concrete', label: roofTypes.concrete, image: concreteRoof },
  { value: 'tiles', label: roofTypes.tiles, image: tilesRoof },
  { value: 'other', label: roofTypes.other, image: otherRoof },
] satisfies SiteOption<SizingSiteDraft['roofType']>[]

const shadingOptions = [
  { value: 'yes', label: 'Oui', image: shadedPanels },
  { value: 'no', label: 'Non', image: clearPanels },
] satisfies SiteOption<SizingSiteDraft['shading']>[]

const equipmentOptions = [
  { value: 'yes', label: 'Oui', image: existingEquipment },
  { value: 'no', label: 'Non', image: emptySite },
] satisfies SiteOption<SizingSiteDraft['existingEquipment']>[]

function IllustratedChoices<Value extends string>({ label, value, options, onChange, compact = false }: {
  label: string
  value: Value | ''
  options: SiteOption<Value>[]
  onChange: (value: Value) => void
  compact?: boolean
}) {
  const name = useId()
  return <fieldset className={`sizingSiteChoices${compact ? ' sizingSiteChoices--compact' : ''}`}>
    <legend>{label}</legend>
    <div className={`sizingSiteOptions${options.length > 2 ? ` sizingSiteOptions--${options.length}` : ''}`}>
      {options.map(option => <label className="sizingSiteOption" key={option.value}>
        <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
        <span className="sizingSiteOptionCheck" aria-hidden="true"><Check size={13} /></span>
        <img src={option.image} alt="" />
        <span>{option.label}</span>
      </label>)}
    </div>
  </fieldset>
}

export function SizingInstallationSitePage() {
  const flow = readSizingFlow(useLocation().search)
  return <InstallationSiteForm key={flow} flow={flow} />
}

function InstallationSiteForm({ flow }: { flow: SizingFlow }) {
  const navigate = useNavigate()
  const [site, setSite] = useState(() => readSizingSite(flow))
  const [electricity, setElectricity] = useState(() => readSizingElectricity(flow))
  const [saveError, setSaveError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [loadingPhotos, setLoadingPhotos] = useState(false)
  const backLabel = flow === 'building' ? 'Retour à l’immeuble' : 'Retour aux besoins'
  const setField = <Key extends keyof SizingSiteDraft>(field: Key, value: SizingSiteDraft[Key]) => {
    setSite(current => ({ ...current, [field]: value }))
  }

  useEffect(() => {
    try {
      saveSizingSite(flow, site)
      saveSizingElectricity(flow, electricity)
      setSaveError('')
    } catch {
      setSaveError(saveErrorMessage)
    }
  }, [flow, site, electricity])

  const addPhotos = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!files.length) return
    const remaining = sitePhotoLimit - site.photos.length
    setLoadingPhotos(true)
    const results = await Promise.allSettled(files.slice(0, remaining).map(prepareSitePhoto))
    const photos = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])
    const invalid = results.find(result => result.status === 'rejected')
    setSite(current => ({ ...current, photos: [...current.photos, ...photos] }))
    const validationMessage = files.length > remaining ? `Vous pouvez ajouter jusqu’à ${sitePhotoLimit} photos.` : ''
    setPhotoError(invalid?.reason instanceof Error ? invalid.reason.message : validationMessage)
    setLoadingPhotos(false)
  }

  const continueToRecommendation = () => {
    if (!electricity.connected) return
    try {
      saveSizingSite(flow, site)
      saveSizingElectricity(flow, electricity)
      navigate(sizingRecommendationPath(flow))
    } catch {
      setSaveError(saveErrorMessage)
    }
  }

  const address = site.address
  const communes = shopCommunes(address.city)

  return <Page className="sizingInstallationSitePage" title="Site d’installation" sub="Renseignez l’adresse, le raccordement électrique et les conditions de pose.">
    <DetailLayout sidebarLabel="Récapitulatif du site" sidebar={<SizingSiteSummary site={site} electricity={electricity} showEmpty />}>
      <form className="sizingSiteForm" onSubmit={event => { event.preventDefault(); continueToRecommendation() }}>
        <DetailCard title="Adresse du site" meta={<MapPin size={20} />}>
          <div className="sizingSiteAddressGrid">
            <label>Ville <span aria-hidden="true">*</span><select required value={address.city} onChange={event => setField('address', { ...address, city: event.target.value, commune: '' })}>
              {shopCities.map(city => <option key={city}>{city}</option>)}
            </select></label>
            <label>Commune <span aria-hidden="true">*</span><select required value={address.commune} onChange={event => setField('address', { ...address, commune: event.target.value })}>
              <option value="">Sélectionner une commune</option>
              {communes.map(commune => <option key={commune}>{commune}</option>)}
            </select></label>
            <label>Quartier <span aria-hidden="true">*</span><input required pattern=".*\S.*" value={address.neighborhood} onChange={event => setField('address', { ...address, neighborhood: event.target.value })} placeholder="Nom du quartier" /></label>
            <label>Avenue ou rue<input value={address.street} onChange={event => setField('address', { ...address, street: event.target.value })} placeholder="Nom de l’avenue ou de la rue" /></label>
            <label>Numéro<input value={address.number} onChange={event => setField('address', { ...address, number: event.target.value })} placeholder="Ex. 12B" /></label>
          </div>
        </DetailCard>
        <DetailCard title="Raccordement électrique" meta={<PlugZap size={20} />}>
          <div className="sizingSiteGridConnection">
            <ChoiceGroup label="Le site est-il raccordé au réseau électrique ?" value={electricity.connected} options={gridOptions} onChange={value => {
              setElectricity(current => value === 'yes' ? { ...current, connected: 'yes' } : { connected: 'no', connection: '' })
            }} />
            {electricity.connected === 'yes' && <IllustratedChoices label="Type de raccordement" value={electricity.connection} options={connectionOptions} onChange={connection => setElectricity({ connected: 'yes', connection })} compact />}
          </div>
        </DetailCard>
        <DetailCard title="Emplacement des panneaux" meta={<SolarPanel size={20} />}>
          <IllustratedChoices label="Où seront installés les panneaux ?" value={site.panelLocation} options={locations} onChange={value => setSite(current => ({ ...current, panelLocation: value, roofType: value === 'ground' ? '' : current.roofType }))} />
          {site.panelLocation === 'roof' && <IllustratedChoices label="Type de toiture" value={site.roofType} options={roofs} onChange={value => setField('roofType', value)} compact />}
        </DetailCard>

        <DetailCard title="Surface et contraintes" meta={<Ruler size={20} />}>
          <div className="sizingSiteMeasureGrid">
            <SizingMeasurement label="Surface disponible pour les panneaux" unit="m²" value={site.availableArea} hint="Toiture bien exposée ou terrain dégagé." onChange={value => setField('availableArea', value)} />
            <SizingMeasurement label="Distance entre le local technique et le tableau électrique" unit="m" value={site.electricalDistance} onChange={value => setField('electricalDistance', value)} />
          </div>
          <IllustratedChoices label="Y a-t-il de l’ombrage ou d’autres contraintes ?" value={site.shading} options={shadingOptions} onChange={value => setField('shading', value)} compact />
          <p className="sizingSiteFieldHint">Par exemple des arbres, des bâtiments voisins ou une toiture fragile.</p>
          <IllustratedChoices label="Avez-vous déjà des panneaux solaires ou des batteries ?" value={site.existingEquipment} options={equipmentOptions} onChange={value => setField('existingEquipment', value)} compact />
        </DetailCard>

        <DetailCard title="Accès au site et photos" meta={<MapPin size={20} />}>
          <div className="sizingSiteField">
            <label htmlFor="sizing-site-access">Accès au site</label>
            <textarea id="sizing-site-access" rows={3} value={site.accessNotes} onChange={event => setField('accessNotes', event.target.value)} placeholder="Ex. route praticable, accès camion, distance depuis la ville…" />
          </div>
          <div className="sizingSitePhotos">
            <b>Photos <small>(facultatif)</small></b>
            {site.photos.length > 0 && <ul className="sizingSitePhotoGrid">
              {site.photos.map(photo => <li key={photo.id}>
                <img src={photo.src} alt={photo.name} />
                <button type="button" aria-label={`Retirer ${photo.name}`} onClick={() => { setField('photos', site.photos.filter(current => current.id !== photo.id)); setPhotoError('') }}><X size={15} /></button>
              </li>)}
            </ul>}
            {site.photos.length < sitePhotoLimit && <label className="sizingSiteUpload">
              <ImagePlus size={20} aria-hidden="true" />
              <span><strong>{loadingPhotos ? 'Préparation des photos…' : 'Ajouter des photos'}</strong><small>JPEG, PNG ou WebP · jusqu’à {sitePhotoLimit} photos</small></span>
              <input type="file" multiple accept={sitePhotoTypes.join(',')} disabled={loadingPhotos} onChange={addPhotos} />
            </label>}
            {site.photos.length === sitePhotoLimit && <p className="sizingSiteFieldHint"><Camera size={15} /> {sitePhotoLimit} photos ajoutées</p>}
            {photoError && <p className="sizingSiteError" role="alert">{photoError}</p>}
          </div>
        </DetailCard>

        {saveError && <p className="sizingSiteError" role="alert">{saveError}</p>}
        <footer className="sizingSiteActions">
          <Button type="button" secondary onClick={() => navigate(sizingNeedsPath(flow))}><ArrowLeft size={17} />{backLabel}</Button>
          <Button type="submit" disabled={loadingPhotos || !electricity.connected}>Voir les solutions <ArrowRight size={18} /></Button>
        </footer>
      </form>
    </DetailLayout>
  </Page>
}
