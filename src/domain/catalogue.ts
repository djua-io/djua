export type CatalogueCategory='Tous'|'Panneaux solaires'|'Batteries'|'Onduleurs'|'Accessoires'
export type CatalogueSizingSpecs = {
  source: string
  lengthMm?: number
  widthMm?: number
  continuousKw?: number
  gridPeakKva?: number
  backupPeakKva?: number
  phase?: 'single' | 'three'
}

export type CatalogueProduct={name:string;brand:string;category:Exclude<CatalogueCategory,'Tous'>;power:string;detail:string;price:string;image:string;active:boolean;used:boolean;sizingSpecs?:CatalogueSizingSpecs}

export function catalogueRating(product: CatalogueProduct, unit: 'W' | 'kWh' | 'kVA') {
  const match = product.power.trim().match(/^(\d+(?:[,.]\d+)?)\s*(W|kWh|kVA)$/i)
  return match?.[2].toLowerCase() === unit.toLowerCase() ? Number(match[1].replace(',', '.')) : 0
}

export function catalogueUsdPrice(product: CatalogueProduct) {
  const value = product.price.trim().replace(/\s/g, '').match(/^(\d+(?:[,.]\d+)?)(?:\$|USD)$/i)
  return value ? Number(value[1].replace(',', '.')) : undefined
}
