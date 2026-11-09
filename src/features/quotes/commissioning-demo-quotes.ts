import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { jeanQuoteItems } from './quote-line-items'

const clients = [
  ['00124', 'Maison Bolingo', 'Avenue de la Justice, Gombe', 'Maison individuelle'],
  ['00123', 'Pharmacie Espoir', 'Boulevard du 30 Juin, Gombe', 'Entreprise'],
  ['00122', 'Alain Mukendi', 'Quartier Joli Parc, Ngaliema', 'Maison individuelle'],
  ['00121', 'Centre médical Lumière', '12e Rue, Limete', 'Entreprise'],
  ['00120', 'Résidence Mavungu', 'Avenue du Fleuve, Gombe', 'Maison individuelle'],
  ['00119', 'Atelier Nzambe', 'Avenue de l’École, Ngaliema', 'Entreprise'],
  ['00118', 'École Saint-Paul', 'Avenue Kasa-Vubu, Kintambo', 'Établissement scolaire'],
]
export const commissioningDemoQuotes: Record<string, QuoteDirectoryEntry> = Object.fromEntries(clients.map(([number, client, address, type]) => {
  const id = `OE-2026-01${number.slice(-3)}`
  return [id, { id, client, address, type, city: 'Kinshasa, RDC', phone: '+243 81 000 2400', email: '', salesRepresentative: 'Chris M.', date: '26 oct. 2026', validUntil: '25 nov. 2026', status: 'Accepté', amount: 2850, payment: 'Comptant', monthly: 'Paiement unique', system: '2,4 kWc · 5 kWh · 3 kVA', action: 'Créer le dossier', actionCopy: 'Passer à l’installation', tone: '', source: 'demo', items: jeanQuoteItems.map(item => ({ ...item })) }]
}))
