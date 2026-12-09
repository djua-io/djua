import { canCreateQuotes, type QuoteDirectoryEntry } from '../../domain/quotes'
import { canViewShop, demoRecordShop, workspaceShopId } from '../../domain/workspace-access'
import { canReadWorkspaceRecord, isDemoWorkspace, selectedWorkspaceShop, workspaceActor } from '../access/workspace'
import { quoteRecords } from './quote-records'

export const quoteShop = (quote: Pick<QuoteDirectoryEntry, 'id' | 'shopId'>) => workspaceShopId(quote.shopId) || (isDemoWorkspace() ? demoRecordShop(quote.id) : '')
export const quoteOwner = (quote: QuoteDirectoryEntry) => quote.salesRepresentativeId || (isDemoWorkspace() && quoteShop(quote) === 'demo-gombe' ? 'sales' : '')

export function canReadQuote(quote: QuoteDirectoryEntry) {
  const actor = workspaceActor()
  if (!actor) return true
  const shop = quoteShop(quote)
  return actor.role === 'technician' ? canViewShop(actor, shop) : canReadWorkspaceRecord(shop, quoteOwner(quote))
}

export function canStartQuote() {
  const actor = workspaceActor()
  return Boolean(actor && canCreateQuotes(actor.role) && selectedWorkspaceShop(actor))
}

export function canManageConfiguredQuote(quote: QuoteDirectoryEntry) {
  const actor = workspaceActor()
  return canReadQuote(quote) && (actor?.role !== 'technician' || quote.salesRepresentativeId === actor.id)
}

export function readDemoQuotes() {
  return isDemoWorkspace() ? Object.values(quoteRecords).filter(canReadQuote) : []
}

export function canReadDemoQuote(id: string) {
  return isDemoWorkspace() && Boolean(quoteRecords[id] && canReadQuote(quoteRecords[id]))
}
