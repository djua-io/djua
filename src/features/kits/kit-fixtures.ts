import { kitComponentFromText, type Kit, type KitsState } from '../../domain/kits'

export const tvKitId = 'orange-tv-24'

const offers: Kit[] = [
  { id: tvKitId, sku: 'OE-TV24', name: 'Orange Énergie TV 24″ + Ventilateur', contents: ['Téléviseur 24″ avec télécommande', 'Ventilateur avec panneau dédié', '5 lampes avec interrupteurs', 'Panneau solaire 40 W', 'Batterie lithium 122 Wh', 'Radio FM et recharge USB'], unitPrice: 75500, paymentPlan: { firstPayment: 30500, months: 18 }, lowStock: 3, active: true },
  { id: 'orange-gold-family', sku: 'OE-FAM', name: 'Orange Énergie Gold Family', contents: ['5 lampes avec interrupteurs', 'Panneau solaire 12 W', 'Batterie lithium 122 Wh', 'Radio FM et recharge USB'], unitPrice: 33900, paymentPlan: { firstPayment: 10500, months: 18 }, lowStock: 4, active: true },
  { id: 'orange-gold-basic', sku: 'OE-BAS', name: 'Orange Énergie Gold Basic', contents: ['3 lampes avec interrupteurs', 'Panneau solaire 6 W', 'Batterie lithium 122 Wh', 'Radio FM et recharge USB'], unitPrice: 24700, paymentPlan: { firstPayment: 8500, months: 18 }, lowStock: 4, active: true },
].map(kit => ({ ...kit, contents: kit.contents.map(kitComponentFromText) }))

export function demoKitPaymentPlan({ id, unitPrice }: Pick<Kit, 'id' | 'unitPrice'>) {
  return offers.find(kit => kit.id === id && kit.unitPrice === unitPrice)?.paymentPlan
}

export function initialKits(demo: boolean): KitsState {
  const kits = demo ? offers : []
  const opening = [
    { shopId: 'demo-gombe', quantities: [6, 12, 16] },
    { shopId: 'demo-limete', quantities: [2, 8, 12] },
    { shopId: 'demo-matete', quantities: [0, 3, 9] },
  ]
  return {
    kits, sales: [], commandIds: [],
    movements: opening.flatMap(({ shopId, quantities }) => kits.flatMap((kit, index) => quantities[index] ? [{
      id: 'initial:' + shopId + ':' + kit.id, shopId, kitId: kit.id, quantity: quantities[index], kind: 'opening' as const,
      at: '2026-11-01T08:00:00.000Z', actor: 'Démonstration', note: 'Stock initial',
    }] : [])),
  }
}
