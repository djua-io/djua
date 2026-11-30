import type { KitMovementKind } from '../../domain/kits'

const money = new Intl.NumberFormat('fr-CD', { style: 'currency', currency: 'USD' })
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Kinshasa' })
export const kitMoney = (cents: number) => money.format(cents / 100)
export const kitDate = (value: string) => date.format(new Date(value))
export const toCents = (value: string) => /^\d+(?:[.,]\d{1,2})?$/.test(value) ? Math.round(Number(value.replace(',', '.')) * 100) : NaN
export const movementLabels: Record<KitMovementKind, string> = {
  opening: 'Stock initial', receipt: 'Réception', correction: 'Correction',
  'transfer-in': 'Transfert entrant', 'transfer-out': 'Transfert sortant', sale: 'Vente', return: 'Retour en stock',
}
