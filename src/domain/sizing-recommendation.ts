import type { QuoteLineItem } from './quotes'
import type { WorkspaceSettings } from './settings'
import type { SizingElectricity } from './sizing-electricity'
import type { SizingTechnical, SeasonalSolar } from './sizing-technical'

export const sizingSolutions = {
  backup: { title: 'Batteries de secours', subtitle: 'Stocker le courant du réseau pour les coupures.' },
  hybrid: { title: 'Solaire + batteries', subtitle: 'Produire le jour et stocker pour le soir.' },
  solar: { title: 'Solaire seul', subtitle: 'Réduire la facture en journée.' },
} as const

export type SizingSolution = keyof typeof sizingSolutions
export type SizingRecommendation = {
  solution?: SizingSolution
  objective?: SizingSolution | 'advice'
  system: string
  basePrice: number
  panelCount: number
  panelWatts: number
  batteryKwh: number
  inverterKva: number
  technical?: SizingTechnical
}

export const legacyRecommendationKey = 'djua-recommendation'
export const sizingRecommendationKey = (id?: string, flow = 'direct') => `${legacyRecommendationKey}:${id || 'jean'}:${flow}`
const batteryModuleKwh = 5

export function recommendedSizingSolution(electricity: SizingElectricity | null, energy: { daily: number; night: number }): 'solar' | 'hybrid' {
  return electricity?.connected === 'yes' && energy.daily > 0 && energy.night === 0 ? 'solar' : 'hybrid'
}

export function solutionRequiresGrid(solution: SizingSolution) {
  return solution === 'backup' || solution === 'solar'
}

export function sizingEquipment(system: Omit<SizingRecommendation, 'system' | 'basePrice'>): QuoteLineItem[] {
  const items: QuoteLineItem[] = []
  if (system.panelCount > 0) items.push({ kind: 'panels', name: 'Panneaux solaires', details: `${system.panelWatts} W`, description: 'Production solaire', quantity: system.panelCount, unitPrice: 320 })
  if (system.batteryKwh > 0) items.push({ kind: 'battery', name: 'Batterie LiFePO₄', details: `${batteryModuleKwh} kWh / module`, description: 'Stockage d’énergie', quantity: Math.ceil(system.batteryKwh / batteryModuleKwh), unitPrice: 950 })
  const name = system.solution === 'solar' ? 'Onduleur réseau' : system.solution === 'backup' ? 'Onduleur-chargeur' : 'Onduleur hybride'
  items.push({ kind: 'inverter', name, details: `${system.inverterKva} kVA`, description: 'Alimentation des appareils', quantity: 1, unitPrice: system.inverterKva <= 2 ? 420 : system.inverterKva <= 3 ? 600 : 780 })
  return items
}

export function validSizingRecommendation(system: SizingRecommendation) {
  if (!Number.isInteger(system.panelCount) || system.panelCount < 0 || !Number.isFinite(system.batteryKwh) || system.batteryKwh < 0) return false
  if (!Number.isFinite(system.inverterKva) || system.inverterKva <= 0 || !Number.isFinite(system.basePrice) || system.basePrice <= 0) return false
  if (system.panelCount > 0 && (!Number.isFinite(system.panelWatts) || system.panelWatts <= 0)) return false
  if (system.solution === 'backup') return system.panelCount === 0 && system.batteryKwh > 0
  if (system.solution === 'solar') return system.panelCount > 0 && system.batteryKwh === 0
  return system.panelCount > 0 && system.batteryKwh > 0
}

const roundHalf = (value: number) => Math.ceil(value * 2) / 2
export const formatSizingNumber = (number: number) => number.toLocaleString('fr-FR', { maximumFractionDigits: 2 })

export function sizeRecommendation(solution: SizingSolution, energy: { daily: number; night: number; peak: number }, policy: WorkspaceSettings['sizing'], site?: {
  seasonalSolar?: SeasonalSolar
  backup?: NonNullable<SizingTechnical['backup']> & { runningWatts: number }
  offGrid?: boolean
}) {
  const hasPanels = solution !== 'backup'
  const hasBattery = solution !== 'solar'
  const daylightLoad = Math.max(0, energy.daily - energy.night) / 1000
  const coveredLoad = solution === 'solar' ? daylightLoad : energy.daily / 1000
  const solarShare = !hasPanels || !energy.daily ? 0 : Math.round(coveredLoad / (energy.daily / 1000) * 100)
  const solarTarget = hasPanels ? Math.max(coveredLoad, .8) * (1 + policy.safetyMargin / 100) : 0
  const panelYield = policy.panelWatts / 1000 * (site?.seasonalSolar?.hours ?? policy.solarHours) * policy.performanceRatio / 100
  const panelCount = hasPanels ? Math.max(1, Math.ceil(solarTarget / panelYield)) : 0
  const autonomyHours = hasBattery ? site?.backup?.hours ?? (solution === 'backup' ? 6 : policy.autonomyDays * 24) : 0
  const dailyLoad = Math.max(energy.daily / 1000, .8)
  const nightReserve = solution === 'hybrid' ? (site?.offGrid ? dailyLoad * policy.autonomyDays : energy.night / 1000) : 0
  const reserve = site?.backup ? Math.max(nightReserve, site.backup.energyKwh) : dailyLoad * (autonomyHours / 24)
  // A preliminary allowance for discharge losses. The technician checks the selected equipment values.
  const minimumBatteryKwh = Math.max(.01, reserve) / (policy.batteryUsable / 100) / (site?.backup ? .9 : 1)
  const batteryKwh = hasBattery ? Math.ceil(minimumBatteryKwh / batteryModuleKwh) * batteryModuleKwh : 0
  const runningKw = Math.max(solution === 'backup' && site?.backup ? site.backup.runningWatts : energy.peak, site?.backup?.runningWatts ?? 0) / 1000
  const inverterKva = roundHalf(Math.max(1.5, Math.max(runningKw, .6) * (1 + policy.inverterMargin / 100) * (solution === 'hybrid' ? 1.2 : 1)))
  const system = { solution, panelCount, panelWatts: policy.panelWatts, batteryKwh, inverterKva }
  const solarKw = panelCount * policy.panelWatts / 1000
  const components = [`${formatSizingNumber(solarKw)} kWc`, `${formatSizingNumber(batteryKwh)} kWh`, `${formatSizingNumber(inverterKva)} kVA`]
  const systemLabel = [hasPanels ? components[0] : '', hasBattery ? components[1] : '', components[2]].filter(Boolean).join(' · ')
  const basePrice = sizingEquipment(system).reduce((total, item) => total + item.quantity * item.unitPrice, 250)
  return { ...system, system: systemLabel, basePrice, solarKw, solarShare, solarTarget, autonomyHours, reserve, runningKw, production: panelCount * panelYield }
}
