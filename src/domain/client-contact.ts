export const contactChannels = ['WhatsApp', 'Appel', 'E-mail'] as const
export type ContactChannel = typeof contactChannels[number]
export type ClientContactPlan = { date: string; channel: ContactChannel; note: string; createdAt: string }

export function scheduledDateError(date: string, today: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date + 'T12:00:00Z')) || new Date(date + 'T12:00:00Z').toISOString().slice(0, 10) !== date) return 'Choisissez une date valide.'
  if (date < today) return 'Choisissez une date à partir d’aujourd’hui.'
}
export function clientContactPlanError(plan: Pick<ClientContactPlan, 'date' | 'channel'>, today: string) {
  return scheduledDateError(plan.date, today) || (!contactChannels.includes(plan.channel) ? 'Choisissez un canal de contact.' : undefined)
}
