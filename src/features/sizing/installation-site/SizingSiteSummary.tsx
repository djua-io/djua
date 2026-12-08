import { MapPin } from 'lucide-react'
import { DetailCard } from '../../../shared/ui'
import { formatSizingSiteAddress } from '../../../domain/sizing-site-address'
import { electricityConnections, type SizingElectricity } from '../../../domain/sizing-electricity'
import { panelLocations, roofTypes, type SizingSiteDraft } from './sizing-site-draft'

const formatMeasure = (value: string, unit: string) => value === '' ? '' : `${Number(value).toLocaleString('fr-FR')} ${unit}`
const formatAnswer = (value: SizingSiteDraft['shading']) => value === '' ? '' : value === 'yes' ? 'Oui' : 'Non'

function siteFacts(site: SizingSiteDraft, electricity?: SizingElectricity) {
  const facts: [string, string][] = [
    ['Adresse', site.address.commune ? formatSizingSiteAddress(site.address) : ''],
    ['Raccordé au réseau', formatAnswer(electricity?.connected ?? '')],
    ['Type de raccordement', electricity?.connection ? electricityConnections[electricity.connection] : ''],
    ['Emplacement', site.panelLocation && panelLocations[site.panelLocation]],
    ['Type de toiture', site.panelLocation === 'roof' && site.roofType ? roofTypes[site.roofType] : ''],
    ['Surface disponible', formatMeasure(site.availableArea, 'm²')],
    ['Distance au tableau', formatMeasure(site.electricalDistance, 'm')],
    ['Ombrage ou contraintes', formatAnswer(site.shading)],
    ['Équipements existants', formatAnswer(site.existingEquipment)],
    ['Accès au site', site.accessNotes.trim()],
    ['Photos', site.photos.length ? String(site.photos.length) : ''],
  ]
  return facts.filter(([, value]) => value)
}

export function SizingSiteSummary({ site, electricity, showEmpty = false }: { site: SizingSiteDraft; electricity?: SizingElectricity; showEmpty?: boolean }) {
  const facts = siteFacts(site, electricity)
  if (!facts.length && !showEmpty) return null

  return <DetailCard className="sizingSiteSummary" title="Récapitulatif du site" meta={<MapPin size={19} />}>
    {facts.length ? <dl className="sizingSiteFacts">
      {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl> : <p className="detailCardNote">Les informations renseignées apparaîtront ici.</p>}
  </DetailCard>
}
