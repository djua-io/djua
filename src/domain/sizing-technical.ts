import type { SizingElectricity } from './sizing-electricity'
import type { SizingSolution } from './sizing-recommendation'
import { sizing, type Appliance } from './sizing'

export type BackupNeeds = {
  hours: number
  applianceIds: string[]
  startSurgeVa: number
}

export type SeasonalSolar = { hours: number; source: string; provider?: 'nasa-power'; city?: string }

export function sizeBackupNeeds(items: Appliance[], needs: BackupNeeds) {
  const critical = items.filter(item => needs.applianceIds.includes(item.id))
  const energy = sizing(critical)
  return {
    hours: needs.hours,
    loads: critical.map(item => item.name),
    runningWatts: energy.installedWatts,
    energyKwh: Math.min(energy.daily * Math.ceil(needs.hours / 24), energy.installedWatts * needs.hours) / 1000,
    surgeVa: needs.startSurgeVa,
    motorLoad: critical.some(item => /pompe|ascenseur|moteur/i.test(item.name)),
  }
}

export function sizingStartup(items: Appliance[], suppliedVa: number) {
  const motor = items.some(item => item.watts > 0 && item.hours > 0 && /pompe|ascenseur|moteur|compresseur|réfrigérateur|congélateur|climatiseur|lave.linge/i.test(item.name))
  return { kva: suppliedVa > 0 ? suppliedVa / 1000 : undefined, needsVerification: motor && suppliedVa <= 0 }
}

export type SizingTechnical = {
  solution: SizingSolution
  building: boolean
  electricity: SizingElectricity
  availableArea: number
  panelLocation?: string
  roofType?: string
  electricalDistance?: number
  accessNotes?: string
  shading: boolean
  existingEquipment: boolean
  unusualRoof: boolean
  solarTargetKwh: number
  arrayKw?: number
  performanceRatio: number
  seasonalSolar?: SeasonalSolar
  requiredInverterKva: number
  requiredInverterKw?: number
  startup?: { kva?: number; needsVerification: boolean }
  batteryReserveKwh: number
  backup?: {
    hours: number
    loads: string[]
    energyKwh: number
    surgeVa: number
    motorLoad?: boolean
  }
}

export function sizingReviewReasons(technical: SizingTechnical): string[] {
  return [
    technical.building && 'Immeuble ou résidence collective',
    technical.electricity.connected === 'no' && 'Site hors réseau',
    technical.electricity.connected === 'yes' && technical.electricity.connection === 'three' && 'Raccordement triphasé',
    technical.electricity.connected === 'yes' && !['single', 'three'].includes(technical.electricity.connection) && 'Type de raccordement à confirmer',
    technical.solution !== 'backup' && technical.shading && 'Ombrage ou contraintes de pose signalés',
    technical.solution !== 'backup' && technical.unusualRoof && 'Toiture particulière à vérifier',
    technical.availableArea > 0 && Number(technical.arrayKw) > technical.availableArea * .23 && 'Surface déclarée à vérifier avec le plan de pose',
    technical.existingEquipment && 'Équipements existants à intégrer',
    technical.requiredInverterKva >= 5 && 'Onduleur de 5 kVA ou plus',
    Boolean(technical.backup?.surgeVa || technical.backup?.motorLoad) && 'Courant de démarrage à vérifier',
    Number(technical.backup?.hours) > 24 && 'Autonomie demandée supérieure à 24 h',
  ].filter((reason): reason is string => Boolean(reason))
}

export type TechnicalEquipmentKind = 'panels' | 'battery' | 'inverter'
export const technicalEquipmentLabels: Record<TechnicalEquipmentKind, string> = { panels: 'Panneaux solaires', battery: 'Batteries', inverter: 'Onduleurs' }

export function technicalEquipmentKinds(solution: SizingSolution): TechnicalEquipmentKind[] {
  if (solution === 'backup') return ['battery', 'inverter']
  return solution === 'solar' ? ['panels', 'inverter'] : ['panels', 'battery', 'inverter']
}

export type TechnicalReviewEquipment = { name: string; quantity: number; stock: number }
export type TechnicalReviewInput = {
  equipment: Partial<Record<TechnicalEquipmentKind, TechnicalReviewEquipment>>
  solarHours: number
  solarSource: string
  panelArea: number
  availableArea: number
  inverterContinuousKva: number
  inverterContinuousKw: number
  phase: 'single' | 'three' | ''
  inverterSurgeKva: number
  loadSurgeKva: number
  batteryUsablePercent: number
  dischargeEfficiencyPercent: number
  checked: string[]
  notes: string
}

export function technicalReviewChecks(technical: SizingTechnical) {
  return [
    { id: 'site', label: 'Le site, le montage, le passage des câbles et les protections ont été vérifiés.' },
    { id: 'compatibility', label: 'Les fiches techniques, les tensions, les phases et la compatibilité du matériel ont été vérifiées.' },
    ...(technical.solution === 'solar' ? [] : [{ id: 'backup', label: 'Le fonctionnement autonome ou en cas de coupure a été vérifié pour les usages retenus.' }]),
  ]
}

export function technicalReviewError(technical: SizingTechnical, review: TechnicalReviewInput, capacity: { panelsKw: number; batteryKwh: number; inverterKva: number }) {
  const positive = (value: number) => Number.isFinite(value) && value > 0
  const percent = (value: number) => positive(value) && value <= 100
  if (technicalReviewChecks(technical).some(check => !review.checked.includes(check.id))) return 'Confirmez les vérifications techniques applicables.'
  if (!review.notes.trim()) return 'Consignez le résultat de la revue technique.'
  const kinds = technicalEquipmentKinds(technical.solution)
  for (const kind of kinds) {
    const item = review.equipment[kind]
    if (!item || !Number.isInteger(item.quantity) || item.quantity < 1 || !Number.isInteger(item.stock) || item.stock < item.quantity) return 'Choisissez les modèles et confirmez un stock suffisant pour chaque équipement.'
  }
  if (kinds.includes('panels')) {
    if (!positive(review.solarHours) || review.solarHours > 12 || !review.solarSource.trim()) return 'Renseignez les heures solaires du mois de dimensionnement et leur source.'
    if (!positive(review.panelArea) || !positive(review.availableArea) || review.panelArea * review.equipment.panels!.quantity > review.availableArea + 1e-8) return 'La surface utile vérifiée doit couvrir l’emprise des panneaux.'
    if (capacity.panelsKw * review.solarHours * technical.performanceRatio / 100 + 1e-8 < technical.solarTargetKwh) return 'La production estimée du mois de référence est insuffisante pour le besoin retenu.'
  }
  if (!positive(review.inverterContinuousKva) || review.inverterContinuousKva > capacity.inverterKva || review.inverterContinuousKva < technical.requiredInverterKva) return 'La puissance continue vérifiée de l’onduleur doit couvrir le besoin retenu.'
  if (!positive(review.inverterContinuousKw) || review.inverterContinuousKw > review.inverterContinuousKva || review.inverterContinuousKw < (technical.requiredInverterKw ?? 0)) return 'Vérifiez la puissance active continue de l’onduleur en kW.'
  if (!['single', 'three'].includes(review.phase) || (technical.electricity.connected === 'yes' && ['single', 'three'].includes(technical.electricity.connection) && review.phase !== technical.electricity.connection)) return 'Confirmez la phase vérifiée et sa compatibilité avec le raccordement.'
  const requestedSurge = technical.startup?.kva ?? (technical.backup?.surgeVa ?? 0) / 1000
  const needsStartupCheck = technical.startup?.needsVerification ?? Boolean(technical.backup?.motorLoad)
  const availableSurge = review.inverterSurgeKva || review.inverterContinuousKva
  if (!Number.isFinite(review.loadSurgeKva) || review.loadSurgeKva < requestedSurge || (needsStartupCheck && review.loadSurgeKva <= 0) || !positive(availableSurge) || availableSurge < Math.max(review.loadSurgeKva, review.inverterContinuousKva)) return 'Vérifiez que la puissance de pointe de l’onduleur couvre le démarrage des appareils.'
  if (technical.backup) {
    if (!percent(review.batteryUsablePercent) || !percent(review.dischargeEfficiencyPercent)) return 'Renseignez la capacité utile et le rendement de décharge en pourcentage.'
    const usable = capacity.batteryKwh * review.batteryUsablePercent * review.dischargeEfficiencyPercent / 10000
    if (usable + 1e-8 < technical.batteryReserveKwh) return 'La capacité utile de la batterie après les pertes est insuffisante pour l’autonomie visée.'
  }
}
