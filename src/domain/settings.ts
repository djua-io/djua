export type SettingsRole = 'admin' | 'shop-admin' | 'sales' | 'technician'
export type WorkspaceSettings = {
  organization: { name: string; email: string; phone: string; address: string; timezone: string }
  commissioning: { defaultHasBox: boolean }
  interventions: { autoAssign: boolean; maximumTickets: number }
  monitoring: { productionDrop: number; consumptionRise: number; silenceHours: number; movementMeters: number }
  sizing: { autonomyDays: number; safetyMargin: number }
  quotes: { validityDays: number; terms: string }
}
export type PersonalSettings = {
  name: string; email: string
  notifications: { quotes: boolean; commissioning: boolean; monitoring: boolean; interventions: boolean }
}
export const defaultWorkspaceSettings: WorkspaceSettings = {
  organization: { name: 'Orange Énergie', email: 'contact@orange-energie.cd', phone: '+243 81 23 45 678', address: 'Avenue du Haut Commandement, Gombe, Kinshasa, RDC', timezone: 'Africa/Kinshasa' },
  commissioning: { defaultHasBox: true },
  interventions: { autoAssign: true, maximumTickets: 4 },
  monitoring: { productionDrop: 30, consumptionRise: 30, silenceHours: 24, movementMeters: 500 },
  sizing: { autonomyDays: 1, safetyMargin: 20 },
  quotes: { validityDays: 30, terms: 'Installation et prise en main à confirmer avec le client.' },
}
export const defaultPersonalSettings: PersonalSettings = {
  name: 'Chris M.', email: 'chris.m@orange-energie.cd',
  notifications: { quotes: true, commissioning: true, monitoring: true, interventions: true },
}
export const canManageOrganizationSettings = (role: SettingsRole) => role === 'admin'
/** Validate both edited data and persisted demo configuration before it is used. */
export function workspaceSettingsError(settings: WorkspaceSettings): string | undefined {
  if (typeof settings.commissioning.defaultHasBox !== 'boolean' || typeof settings.interventions.autoAssign !== 'boolean') return 'Vérifiez les règles de mise en service et d’affectation.'
  if (!['Africa/Kinshasa', 'Africa/Lubumbashi'].includes(settings.organization.timezone)) return 'Sélectionnez un fuseau horaire proposé.'
  if (!settings.organization.name.trim()) return 'Renseignez le nom de l’organisation.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.organization.email)) return 'Renseignez une adresse e-mail valide.'
  const ranges: [number, number, number, string][] = [
    [settings.interventions.maximumTickets, 1, 20, 'La capacité par technicien doit être comprise entre 1 et 20 tickets.'],
    [settings.monitoring.productionDrop, 1, 100, 'La baisse de production doit être comprise entre 1 et 100 %.'],
    [settings.monitoring.consumptionRise, 1, 300, 'La hausse de consommation doit être comprise entre 1 et 300 %.'],
    [settings.monitoring.silenceHours, 1, 168, 'Le délai sans données doit être compris entre 1 et 168 heures.'],
    [settings.monitoring.movementMeters, 10, 10000, 'La distance doit être comprise entre 10 et 10 000 mètres.'],
    [settings.sizing.autonomyDays, 1, 7, 'L’autonomie doit être comprise entre 1 et 7 jours.'],
    [settings.sizing.safetyMargin, 0, 50, 'La marge doit être comprise entre 0 et 50 %.'],
    [settings.quotes.validityDays, 1, 365, 'La validité doit être comprise entre 1 et 365 jours.'],
  ]
  return ranges.find(([value, min, max]) => !Number.isInteger(value) || value < min || value > max)?.[3]
}
