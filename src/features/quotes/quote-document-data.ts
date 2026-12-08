import { preliminarySizingText, type QuoteDirectoryEntry, type QuoteLineItem } from '../../domain/quotes'
import { renderMessage } from '../../domain/settings'

export function quoteFieldVisible(quote: QuoteDirectoryEntry, field: string) {
  const policy = quote.policy
  return !policy || policy.documents.fields.some(value => value === field && policy.templateFields.includes(value))
}

export function quoteDocumentItems(quote: QuoteDirectoryEntry) {
  const isService = (item: QuoteLineItem) => ['installation', 'cables', 'mounting'].includes(item.kind)
  return (quote.items ?? []).filter(item => quoteFieldVisible(quote, isService(item) ? 'services' : 'equipment'))
}

export function configuredQuoteExportRows(quote: QuoteDirectoryEntry) {
  const policy = quote.policy
  if (!policy) return []
  const visible = (field: string) => quoteFieldVisible(quote, field)
  const money = (amount: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: policy.documents.currency }).format(amount)
  const rows: string[][] = [['Orange Énergie', policy.organization.legalName, quote.id]]
  if (visible('client')) rows.push(['Client', quote.client, ''])
  if (visible('address') && quote.address) rows.push(['Adresse d’installation', quote.address, ''])
  if (visible('dates')) rows.push(['Émission', quote.date, ''], ['Validité', quote.validUntil ?? '', ''])
  if (visible('system') && quote.system) rows.push(['Système recommandé', quote.system, ''])
  if (quote.preliminarySizing) rows.push(['Dimensionnement', preliminarySizingText, ''])
  rows.push(...quoteDocumentItems(quote).map(item => [item.name, `${item.details ? `${item.details} · ` : ''}${item.quantity} × ${money(item.unitPrice)}`, money(item.quantity * item.unitPrice)]))
  rows.push(['Total du système TTC', '', money(policy.cashTotal)])
  if (visible('payment')) {
    if (policy.monthlyAmount > 0) {
      const last = Math.round((quote.amount - policy.deposit - policy.monthlyAmount * (policy.quotes.defaultDuration - 1)) * 100) / 100
      rows.push(['Versement initial', '', money(policy.deposit)], ['Mensualités', quote.payment, money(policy.monthlyAmount)])
      if (last !== policy.monthlyAmount) rows.push(['Dernière mensualité', '', money(last)])
    }
    rows.push(['Total à payer', quote.payment, money(quote.amount)], ['Modalités de paiement', policy.documents.paymentTerms, ''])
  }
  if (visible('services')) rows.push(['Garantie', renderMessage(policy.documents.warranty, { warranty_years: String(policy.quotes.warrantyYears) }), ''], ['Installation', policy.documents.installationTerms, ''])
  rows.push(['Conditions', policy.quotes.terms, ''], ['Note', policy.documents.footer, ''])
  return rows
}
