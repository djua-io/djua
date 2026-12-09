import { catalogueRating, catalogueUsdPrice, type CatalogueProduct } from '../../domain/catalogue'
import type { QuoteLineItem } from '../../domain/quotes'
import { sizingEquipment, type SizingRecommendation } from '../../domain/sizing-recommendation'
import { technicalEquipmentKinds, technicalEquipmentLabels, type SizingTechnical, type TechnicalEquipmentKind, type TechnicalReviewInput } from '../../domain/sizing-technical'
import { getCatalogueProducts } from '../catalogue/data'

const units = { panels: 'W', battery: 'kWh', inverter: 'kVA' } as const
const productReference = (product: CatalogueProduct) => product.name + ' · ' + product.brand
function reviewCatalogueProduct(catalogue: ReturnType<typeof technicalCatalogue>, kind: TechnicalEquipmentKind, review: TechnicalReviewInput) {
  return catalogue(kind).find(product => productReference(product) === review.equipment[kind]?.name)
}

export function catalogueReviewFacts(technical: SizingTechnical, review: TechnicalReviewInput, catalogue = technicalCatalogue()) {
  const panel = reviewCatalogueProduct(catalogue, 'panels', review)?.sizingSpecs
  const inverter = reviewCatalogueProduct(catalogue, 'inverter', review)
  const specs = inverter?.sizingSpecs
  return {
    panelArea: panel?.lengthMm && panel.widthMm ? panel.lengthMm * panel.widthMm / 1_000_000 : undefined,
    inverterContinuousKva: inverter ? catalogueRating(inverter, 'kVA') || undefined : undefined,
    inverterContinuousKw: specs?.continuousKw,
    inverterSurgeKva: technical.solution === 'solar' ? specs?.gridPeakKva : specs?.backupPeakKva,
    inverterPhase: specs?.phase,
    panelSource: panel?.source,
    inverterSource: specs?.source,
  }
}

export function reviewWithCatalogueFacts(technical: SizingTechnical, review: TechnicalReviewInput, facts = catalogueReviewFacts(technical, review)): TechnicalReviewInput {
  const suppliedStartup = technical.startup?.kva ?? (technical.backup?.surgeVa ?? 0) / 1000
  return {
    ...review,
    panelArea: facts.panelArea ?? review.panelArea,
    inverterContinuousKva: facts.inverterContinuousKva ?? review.inverterContinuousKva,
    inverterContinuousKw: facts.inverterContinuousKw ?? review.inverterContinuousKw,
    inverterSurgeKva: facts.inverterSurgeKva ?? review.inverterSurgeKva,
    loadSurgeKva: Math.max(suppliedStartup, review.loadSurgeKva),
  }
}

const catalogueLine = (kind: TechnicalEquipmentKind, product: CatalogueProduct, quantity: number): QuoteLineItem => ({
  kind, name: product.name, catalogueProduct: productReference(product), quantity,
  details: [product.brand, product.detail].filter(Boolean).join(' · '),
  description: product.power, unitPrice: catalogueUsdPrice(product)!,
})

export function technicalCatalogue() {
  const catalogue = getCatalogueProducts().filter(product => product.active && Number.isFinite(catalogueUsdPrice(product)))
  return (kind: TechnicalEquipmentKind) => catalogue.filter(product =>
    product.category === technicalEquipmentLabels[kind] && catalogueRating(product, units[kind]) > 0)
}

export function quotedSizingEquipment(system: SizingRecommendation) {
  const lines = sizingEquipment(system)
  if (!system.technical) return lines
  const catalogue = technicalCatalogue()
  return lines.map(line => {
    const kind = line.kind as TechnicalEquipmentKind
    if (kind === 'panels' || kind === 'battery') {
      const product = catalogue(kind).find(candidate => catalogueRating(candidate, units[kind]) === (kind === 'panels' ? system.panelWatts : 5))
      if (product) return catalogueLine(kind, product, line.quantity)
    }
    // An unverified inverter estimate avoids implying that a catalogue model supports this site.
    return line
  })
}

export function reviewedEquipment(technical: SizingTechnical, review: TechnicalReviewInput) {
  const catalogue = technicalCatalogue()
  const items: QuoteLineItem[] = []
  const capacity = { panelsKw: 0, batteryKwh: 0, inverterKva: 0 }
  for (const kind of technicalEquipmentKinds(technical.solution)) {
    const selection = review.equipment[kind]
    const product = reviewCatalogueProduct(catalogue, kind, review)
    if (!selection || !product) throw new Error('Sélectionnez un modèle actif et tarifé du catalogue pour chaque équipement.')
    if (kind === 'inverter' && selection.quantity !== 1) throw new Error('Retenez un seul onduleur dont les caractéristiques couvrent le projet.')
    const total = catalogueRating(product, units[kind]) * selection.quantity
    if (kind === 'panels') capacity.panelsKw = total / 1000
    else if (kind === 'battery') capacity.batteryKwh = total
    else capacity.inverterKva = total
    items.push(catalogueLine(kind, product, selection.quantity))
  }
  return { items, capacity }
}

export function technicalCatalogueOptions() {
  const catalogue = technicalCatalogue()
  return (kind: TechnicalEquipmentKind) => catalogue(kind).map(product => ({
    value: productReference(product),
    label: [product.name, product.brand, product.price].filter(Boolean).join(' · '),
  }))
}
