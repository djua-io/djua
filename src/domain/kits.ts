import type { IdentityRole } from './identity-access'

export type KitComponent = { name: string; quantity: number; catalogueProductName?: string }
export type KitPaymentPlan = { firstPayment: number; months: number }

export type Kit = {
  id: string
  sku: string
  name: string
  contents: KitComponent[]
  unitPrice: number
  paymentPlan?: KitPaymentPlan | null
  lowStock: number
  active: boolean
}

export function kitComponentFromText(text: string): KitComponent {
  const label = text.trim()
  const match = label.match(/^([1-9]\d*)(?:\s*×\s*|\s*x\s+|\s+(?=lampes\b))(.+)$/i)
  const quantity = Number(match?.[1])
  return match && Number.isSafeInteger(quantity) ? { name: match[2], quantity } : { name: label, quantity: 1 }
}

export const kitPaymentMethods = ['Espèces', 'Mobile Money', 'Virement'] as const
export type KitPaymentMethod = typeof kitPaymentMethods[number]
export type KitPaymentDraft = { amount: number; method: KitPaymentMethod; reference: string }
type Audit = { at: string; actor: string }
export type KitPayment = KitPaymentDraft & Audit & { id: string }
export type KitSale = Audit & {
  id: string; shopId: string; kitId: string; sku: string; kitName: string; unitPrice: number; quantity: number
  sellerId: string; customer: string; phone: string; payments: KitPayment[]
  paymentPlan?: KitPaymentPlan
  cancellation?: Audit & { reason: string }
}

export type KitMovementKind = 'opening' | 'receipt' | 'correction' | 'transfer-in' | 'transfer-out' | 'sale' | 'return'
export type KitMovement = Audit & {
  id: string; shopId: string; kitId: string; quantity: number; kind: KitMovementKind; note: string; otherShopId?: string
}
export type KitsState = { kits: Kit[]; sales: KitSale[]; movements: KitMovement[]; commandIds: string[] }
export type KitsScope = { role: IdentityRole; actorId: string; actorName: string; shopIds: string[]; activeShopIds: string[] }
export type KitCommand =
  | { kind: 'offer'; kit: Kit; expected?: Kit }
  | { kind: 'stock'; kitId: string; shopId: string; mode: 'receipt' | 'correction' | 'transfer'; quantity: number; destinationId: string; note: string; expectedStock: number }
  | { kind: 'sale'; kitId: string; shopId: string; customer: string; phone: string; quantity: number; unitPrice: number; payment: KitPaymentDraft; paymentPlan?: KitPaymentPlan }
  | { kind: 'payment'; saleId: string; payment: KitPaymentDraft }
  | { kind: 'cancel'; saleId: string; reason: string }

export const canOpenKits = (role: IdentityRole) => role === 'admin' || role === 'shop-admin' || role === 'sales'
export const canManageKitStock = (role: IdentityRole) => role === 'admin' || role === 'shop-admin'

export const kitSaleTotal = (sale: Pick<KitSale, 'quantity' | 'unitPrice'>) => sale.quantity * sale.unitPrice
export const kitSalePaid = (sale: KitSale) => sale.payments.reduce((total, payment) => total + payment.amount, 0)
export const kitSaleBalance = (sale: KitSale) => sale.cancellation ? 0 : kitSaleTotal(sale) - kitSalePaid(sale)
export const kitSaleReference = (id: string) => 'KIT-' + id.slice(0, 8).toUpperCase()
export const kitSaleStatus = (sale: KitSale) => sale.cancellation ? 'Annulé' : kitSaleBalance(sale) > 0 ? 'En cours' : 'Soldé'

export function kitTariffTotal({ firstPayment, months }: KitPaymentPlan, monthly: number) {
  const total = firstPayment + months * monthly
  return Number.isSafeInteger(firstPayment) && firstPayment >= 0
    && Number.isSafeInteger(months) && months > 0
    && Number.isSafeInteger(monthly) && monthly > 0
    && Number.isSafeInteger(total) ? total : undefined
}

export function kitInstallments(unitPrice: number, plan: KitPaymentPlan, quantity = 1) {
  const { firstPayment, months } = plan
  const remaining = unitPrice - firstPayment
  if (!Number.isSafeInteger(unitPrice * quantity) || !Number.isSafeInteger(unitPrice)
    || !Number.isSafeInteger(quantity) || quantity < 1
    || !Number.isSafeInteger(firstPayment) || firstPayment < 0
    || !Number.isSafeInteger(months) || months < 1 || months > remaining) return undefined
  const monthly = Math.floor(remaining / months)
  // A final installment absorbs the cent remainder so the schedule totals the exact price.
  return { firstPayment: firstPayment * quantity, months, monthly: monthly * quantity, lastPayment: (monthly + remaining % months) * quantity }
}

export function kitOfferSchedule(kit: Kit, quantity = 1) {
  return kit.paymentPlan ? kitInstallments(kit.unitPrice, kit.paymentPlan, quantity) : undefined
}

const kitCalendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kinshasa' })

export function kitNextInstallment(sale: KitSale) {
  if (kitSaleBalance(sale) <= 0 || !sale.paymentPlan) return undefined
  const schedule = kitInstallments(sale.unitPrice, sale.paymentPlan, sale.quantity)
  if (!schedule) return undefined
  const paid = kitSalePaid(sale)
  const monthlyPaid = Math.max(0, paid - schedule.firstPayment)
  const number = Math.min(schedule.months, Math.floor(monthlyPaid / schedule.monthly) + 1)
  const cumulativeDue = schedule.firstPayment + (number - 1) * schedule.monthly
    + (number === schedule.months ? schedule.lastPayment : schedule.monthly)
  const openedAt = new Date(sale.at)
  if (!Number.isFinite(openedAt.getTime())) return { number, amount: cumulativeDue - paid, date: undefined }
  const [year, month, day] = kitCalendar.format(openedAt).split('-').map(Number)
  const due = new Date(Date.UTC(year, month - 1 + number, 1))
  if (!Number.isFinite(due.getTime())) return { number, amount: cumulativeDue - paid, date: undefined }
  const lastDay = new Date(Date.UTC(due.getUTCFullYear(), due.getUTCMonth() + 1, 0)).getUTCDate()
  due.setUTCDate(Math.min(day, lastDay))
  return { number, amount: cumulativeDue - paid, date: due.toISOString().slice(0, 10) }
}

export function kitStock(movements: KitMovement[], kitId: string, shopId: string) {
  return movements.reduce((total, movement) => total + (movement.kitId === kitId && movement.shopId === shopId ? movement.quantity : 0), 0)
}

export function kitsForScope(state: KitsState, scope: KitsScope) {
  if (!canOpenKits(scope.role)) throw new Error('Ce module n’est pas accessible à votre rôle.')
  const movements = state.movements.filter(movement => scope.shopIds.includes(movement.shopId))
  const quantities = new Map<string, number>()
  for (const row of movements) {
    const key = row.shopId + ':' + row.kitId
    quantities.set(key, (quantities.get(key) ?? 0) + row.quantity)
  }
  return {
    kits: state.kits.filter(kit => scope.role === 'admin' || kit.active || movements.some(movement => movement.kitId === kit.id)),
    movements: canManageKitStock(scope.role) ? movements : [],
    stock: scope.shopIds.flatMap(shopId => state.kits.map(kit => ({ kitId: kit.id, shopId, quantity: quantities.get(shopId + ':' + kit.id) ?? 0 }))),
    sales: state.sales.filter(sale => scope.shopIds.includes(sale.shopId) && (canManageKitStock(scope.role) || sale.sellerId === scope.actorId)),
  }
}

function validatePayment(payment: KitPaymentDraft, max: number) {
  if (!kitPaymentMethods.includes(payment.method)) throw new Error('Choisissez un mode de paiement valide.')
  if (!Number.isSafeInteger(payment.amount) || payment.amount <= 0 || payment.amount > max) {
    throw new Error('Le versement doit être positif et ne pas dépasser le montant à régler.')
  }
}

function validateQuantity(quantity: number, minimum = 1) {
  if (!Number.isSafeInteger(quantity) || quantity < minimum) throw new Error('Saisissez une quantité entière valide.')
}

export function applyKitCommand(state: KitsState, scope: KitsScope, command: KitCommand, id: string, at: string) {
  if (!canOpenKits(scope.role)) throw new Error('Ce module n’est pas accessible à votre rôle.')
  if (state.commandIds.includes(id)) return state

  const audit = { at, actor: scope.actorName }
  const next = { ...state, commandIds: [...state.commandIds, id] }
  const addMovement = (movement: Omit<KitMovement, keyof Audit | 'id'>) => {
    const available = kitStock(next.movements, movement.kitId, movement.shopId)
    if (!Number.isSafeInteger(available + movement.quantity) || available + movement.quantity < 0) {
      throw new Error('Le stock disponible est insuffisant pour ce mouvement.')
    }
    next.movements = [...next.movements, { ...movement, ...audit, id: id + ':' + movement.kind }]
  }
  const recordPayment = (payment: KitPaymentDraft): KitPayment => ({ ...payment, reference: payment.reference.trim(), ...audit, id })

  if (command.kind === 'offer') {
    if (scope.role !== 'admin') throw new Error('Seul un administrateur d’organisation peut modifier les offres.')
    const kit = {
      ...command.kit, sku: command.kit.sku.trim().toUpperCase(), name: command.kit.name.trim(),
      contents: command.kit.contents.map(part => ({ ...part, name: part.name.trim() })),
    }
    if (!kit.sku || !kit.name || !kit.contents.length || !Number.isSafeInteger(kit.unitPrice) || kit.unitPrice <= 0) {
      throw new Error('Renseignez un nom, une référence, la composition et un prix valide.')
    }
    for (const part of kit.contents) {
      if (!part.name) throw new Error('Renseignez le nom de chaque élément du kit.')
      validateQuantity(part.quantity)
    }
    if (!kitOfferSchedule(kit)) {
      throw new Error('Indiquez un premier versement inférieur au prix et une durée permettant au moins un centime par mois.')
    }
    validateQuantity(kit.lowStock, 0)
    const existing = state.kits.find(item => item.id === kit.id)
    if (JSON.stringify(existing) !== JSON.stringify(command.expected)) throw new Error('Cette offre a changé. Rouvrez la fiche pour charger sa dernière version.')
    if (state.kits.some(item => item.id !== kit.id && item.sku === kit.sku)) throw new Error('Cette référence de kit est déjà utilisée.')
    next.kits = existing ? state.kits.map(item => item.id === kit.id ? kit : item) : [...state.kits, kit]
    return next
  }

  if (command.kind === 'stock' || command.kind === 'sale') {
    if (!scope.activeShopIds.includes(command.shopId)) throw new Error('Choisissez un shop actif dans votre périmètre.')
    const kit = state.kits.find(item => item.id === command.kitId)
    if (!kit) throw new Error('Ce kit est introuvable.')
    const { kitId, shopId } = command
    const available = kitStock(state.movements, kitId, shopId)
    if (command.kind === 'stock') {
      if (!canManageKitStock(scope.role)) throw new Error('Ce rôle ne peut pas gérer le stock.')
      validateQuantity(command.quantity, command.mode === 'correction' ? 0 : 1)
      const note = command.note.trim()
      if (command.mode === 'correction') {
        if (!note) throw new Error('Indiquez le motif de la correction.')
        if (available !== command.expectedStock) throw new Error('Le stock a changé. Vérifiez le nouveau solde avant de corriger.')
        if (available === command.quantity) throw new Error('Le stock correspond déjà à la quantité comptée.')
        addMovement({ kitId, shopId, kind: 'correction', quantity: command.quantity - available, note })
      } else if (command.mode === 'transfer') {
        const destination = command.destinationId
        if (destination === shopId || !scope.activeShopIds.includes(destination)) throw new Error('Choisissez un autre shop actif dans votre périmètre.')
        addMovement({ kitId, shopId, kind: 'transfer-out', quantity: -command.quantity, note, otherShopId: destination })
        addMovement({ kitId, shopId: destination, kind: 'transfer-in', quantity: command.quantity, note, otherShopId: shopId })
      } else {
        addMovement({ kitId, shopId, kind: 'receipt', quantity: command.quantity, note })
      }
      return next
    }
    if (!kit.active) throw new Error('Cette offre n’est pas ouverte à la souscription.')
    if (command.unitPrice !== kit.unitPrice) throw new Error('Le prix a changé. Rouvrez la souscription pour consulter le nouveau tarif.')
    validateQuantity(command.quantity)
    const total = kit.unitPrice * command.quantity
    if (!Number.isSafeInteger(total)) throw new Error('Le montant total de la souscription est trop élevé.')
    const customer = command.customer.trim()
    if (!customer) throw new Error('Renseignez le nom du client.')
    const plan = command.paymentPlan
    const configuredPlan = kit.paymentPlan
    const schedule = kitOfferSchedule(kit, command.quantity)
    if (!schedule || !plan || !configuredPlan) throw new Error('Un échéancier mensuel est requis pour ouvrir un abonnement.')
    if (plan.firstPayment !== configuredPlan.firstPayment || plan.months !== configuredPlan.months) {
      throw new Error('Les modalités de paiement ont changé. Vérifiez l’offre avant de confirmer.')
    }
    if (command.payment.amount !== schedule.firstPayment) {
      throw new Error('Le premier versement doit correspondre au montant prévu pour cet abonnement.')
    }
    const payments: KitPayment[] = []
    if (command.payment.amount !== 0) {
      validatePayment(command.payment, total)
      payments.push(recordPayment(command.payment))
    }
    addMovement({ kitId, shopId, kind: 'sale', quantity: -command.quantity, note: kitSaleReference(id) })
    next.sales = [...state.sales, {
      ...audit, id, kitId, shopId, sku: kit.sku, kitName: kit.name, quantity: command.quantity, unitPrice: kit.unitPrice,
      sellerId: scope.actorId, customer, phone: command.phone.trim(), payments, paymentPlan: { ...plan },
    }]
    return next
  }

  const sale = state.sales.find(item => item.id === command.saleId && scope.shopIds.includes(item.shopId)
    && (canManageKitStock(scope.role) || item.sellerId === scope.actorId))
  if (!sale || sale.cancellation) throw new Error('Cet abonnement est inaccessible ou déjà annulé.')
  if (command.kind === 'payment') {
    validatePayment(command.payment, kitSaleBalance(sale))
    next.sales = state.sales.map(item => item.id === sale.id ? { ...sale, payments: [...sale.payments, recordPayment(command.payment)] } : item)
  } else {
    if (!canManageKitStock(scope.role)) throw new Error('Seul un administrateur peut annuler un abonnement et remettre les kits en stock.')
    const reason = command.reason.trim()
    if (!reason) throw new Error('Indiquez le motif de l’annulation.')
    addMovement({ kitId: sale.kitId, shopId: sale.shopId, kind: 'return', quantity: sale.quantity, note: kitSaleReference(sale.id) + ' · ' + reason })
    next.sales = state.sales.map(item => item.id === sale.id ? { ...sale, cancellation: { ...audit, reason } } : item)
  }
  return next
}
