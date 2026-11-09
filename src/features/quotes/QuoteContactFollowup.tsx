import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { ClientContactPlanner } from '../client-contact'

export function QuoteContactFollowup({ detail, onActivity }: { detail: QuoteDirectoryEntry; onActivity: (activity: string) => void }) {
  return <ClientContactPlanner key={detail.id} title="Planifier une relance" contextTitle="Relance client" entityId={'quote:' + detail.id} client={{ name: detail.client, phone: detail.phone, email: detail.email }} onPlanned={plan => onActivity(`Contact planifié le ${new Date(plan.date + 'T12:00:00').toLocaleDateString('fr-FR')} via ${plan.channel}${plan.note ? ' · ' + plan.note : ''}`)} />
}
