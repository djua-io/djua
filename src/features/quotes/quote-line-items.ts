import type { QuoteLineItem } from '../../domain/quotes'

/** Itemization already shown in the original Jean Kabeya quote details. */
export const jeanQuoteItems: QuoteLineItem[] = [
  { kind: 'panels', name: 'Panneaux solaires', details: 'Jinko Solar · Monocristallin · 600 W', description: 'Produisent l’électricité pour vos usages quotidiens.', quantity: 4, unitPrice: 320 },
  { kind: 'battery', name: 'Batterie', details: 'Pylontech · LiFePO₄ · 5 kWh', description: 'Stocke l’énergie pour alimenter la maison le soir et la nuit.', quantity: 1, unitPrice: 950 },
  { kind: 'inverter', name: 'Onduleur', details: 'Deye · Hybride · 3 kVA', description: 'Alimente vos appareils avec une énergie stable et adaptée.', quantity: 1, unitPrice: 420 },
  { kind: 'installation', name: 'Installation et mise en service', description: 'Installation, raccordement et vérification par un technicien.', quantity: 1, unitPrice: 150 },
  { kind: 'cables', name: 'Câbles et connectique', description: 'Relient les équipements de façon sûre et durable.', quantity: 1, unitPrice: 30 },
  { kind: 'mounting', name: 'Structure de fixation', description: 'Maintient les panneaux solidement fixés sur le toit.', quantity: 1, unitPrice: 20 },
]

/** Explicit demo prices keep each existing commercial total and its itemization consistent. */
export const otherDemoQuoteItems: Record<string, QuoteLineItem[]> = Object.fromEntries([
  ['OE-2026-00851', 8, [500, 3000, 1000, 500, 150, 100]],
  ['OE-2026-00852', 4, [200, 650, 450, 150, 60, 40]],
  ['OE-2026-00839', 4, [450, 1200, 800, 300, 60, 40]],
  ['OE-2026-00838', 6, [500, 1500, 1200, 400, 120, 80]],
  ['OE-2026-00833', 6, [450, 1400, 1000, 300, 120, 80]],
  ['OE-2026-00824', 6, [300, 1000, 700, 250, 90, 60]],
].map(([id, panels, prices]) => [id, jeanQuoteItems.map((item, index) => ({ ...item, quantity: index === 0 ? panels as number : 1, unitPrice: (prices as number[])[index] }))]))
