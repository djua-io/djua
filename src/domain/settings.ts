import { defaultFieldTeam, defaultMembers, defaultNotificationRules, defaultShops, defaultTemplates, documentFields, type NotificationRule, type SettingsDevice } from './settings-catalog'
export type SettingsRole = 'admin' | 'shop-admin' | 'sales' | 'technician'
export type BaseWorkspaceSettings = {
  organization: { name: string; email: string; phone: string; address: string; timezone: string }
  commissioning: { defaultHasBox: boolean }
  interventions: { autoAssign: boolean; maximumTickets: number }
  monitoring: { productionDrop: number; consumptionRise: number; silenceHours: number; movementMeters: number }
  sizing: { autonomyDays: number; safetyMargin: number }
  quotes: { validityDays: number; terms: string }
}
export type BasePersonalSettings = {
  name: string; email: string
  notifications: { quotes: boolean; commissioning: boolean; monitoring: boolean; interventions: boolean }
}
const baseWorkspaceSettings: BaseWorkspaceSettings = {
  organization: { name: 'Orange Énergie', email: 'contact@orange-energie.cd', phone: '+243 81 23 45 678', address: 'Avenue du Haut Commandement, Gombe, Kinshasa, RDC', timezone: 'Africa/Kinshasa' },
  commissioning: { defaultHasBox: true },
  interventions: { autoAssign: true, maximumTickets: 4 },
  monitoring: { productionDrop: 30, consumptionRise: 30, silenceHours: 24, movementMeters: 500 },
  sizing: { autonomyDays: 1, safetyMargin: 20 },
  quotes: { validityDays: 30, terms: 'Installation et prise en main à confirmer avec le client.' },
}
const basePersonalSettings: BasePersonalSettings = {
  name: 'Chris M.', email: 'chris.m@orange-energie.cd',
  notifications: { quotes: true, commissioning: true, monitoring: true, interventions: true },
}
export const canManageOrganizationSettings = (role: SettingsRole) => role === 'admin'
/** Validate both edited data and persisted demo configuration before it is used. */
function baseSettingsError(settings: WorkspaceSettings, managed: boolean): string | undefined {
  if (typeof settings.commissioning.defaultHasBox !== 'boolean' || typeof settings.interventions.autoAssign !== 'boolean') return 'Vérifiez les règles de mise en service et d’affectation.'
  if (!['Africa/Kinshasa', 'Africa/Lubumbashi'].includes(settings.organization.timezone)) return 'Sélectionnez un fuseau horaire proposé.'
  if (!settings.organization.name.trim()) return 'Renseignez le nom de l’organisation.'
  if ((!managed || settings.organization.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.organization.email)) return 'Renseignez une adresse e-mail valide.'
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

export const defaultWorkspaceSettings = {
  ...baseWorkspaceSettings,
  organization: { ...baseWorkspaceSettings.organization, country: 'République démocratique du Congo', website: 'https://www.orange.com', currency: 'USD', logo: '', legalName: 'Orange Énergie RDC', registration: '', taxId: '', language: 'fr', dateFormat: 'short', powerUnit: 'W', energyUnit: 'kWh' },
  sizing: { ...baseWorkspaceSettings.sizing, solarHours: 5.1, performanceRatio: 78, batteryUsable: 80, panelWatts: 600, inverterMargin: 25 },
  commissioning: { ...baseWorkspaceSettings.commissioning, workingDays: [1, 2, 3, 4, 5, 6], slots: ['08:00 – 12:00', '12:00 – 16:00', '16:00 – 18:00'], graceDays: 0 },
  interventions: { ...baseWorkspaceSettings.interventions, criticalHours: 4, highHours: 24, normalHours: 72, requireEvidence: false, requireGps: true },
  monitoring: { ...baseWorkspaceSettings.monitoring, productionEnabled: true, consumptionEnabled: true, communicationEnabled: true, movementEnabled: true, baselineDays: 14 },
  quotes: { ...baseWorkspaceSettings.quotes, cashEnabled: true, planEnabled: true, defaultMode: 'plan', durations: [12, 24, 36], defaultDuration: 24, depositPercent: 0, minimumDeposit: 0, annualInterest: 0, capacityWarning: true, capacityPercent: 30, vat: 0, pricesIncludeVat: true, installationIncluded: true, installationFee: 150, deliveryIncluded: true, deliveryFee: 0, accessoriesIncluded: true, upgrades: true, warrantyYears: 2, expiryWarningDays: 7, extensionAllowed: true, extensionDays: 15, draftExpiryDays: 0, autoExpire: false, autoReminder: true, notifyOwner: true, notifyManager: false, importantAmount: 5000, archiveRefusedDays: 90, finalizedLocked: true, duplicateAllowed: true, keepVersions: true },
  documents: { brand: 'Orange Énergie', logo: '', color: '#FF5A00', currency: 'USD', exchangeRate: 1, language: 'fr', showContacts: true, indicative: true, warranty: 'Garantie de {{warranty_years}} ans sur les équipements et l’installation.', paymentTerms: 'Paiement selon les modalités du devis.', installationTerms: 'Installation réalisée par nos équipes.', footer: 'Merci pour votre confiance.', validityClause: 'Ce devis est valable {{validity_days}} jours à compter de sa date d’émission.', salesSignature: 'Équipe commerciale', whatsappMessage: 'Bonjour {{client_name}}, voici votre devis {{quote_id}} pour votre projet solaire. {{quote_url}}', emailSubject: 'Votre devis {{quote_id}}', emailMessage: 'Bonjour {{client_name}}, veuillez trouver votre devis pour votre projet solaire. Cordialement, {{sales_name}}.', pdfEnabled: true, whatsappEnabled: true, emailEnabled: true, fields: [...documentFields] },
  numbering: { quotePrefix: 'OE', orderPrefix: 'BC', commissioningPrefix: 'MES', interventionPrefix: 'INT', separator: '-', includeYear: true, includeMonth: false, includeShop: false, reset: 'never', quoteNext: 900, orderNext: 1, commissioningNext: 126, interventionNext: 189 },
  notifications: { app: true, email: false, sms: false, whatsapp: false, dailyDigest: false, dailyTime: '18:00', weeklyDigest: false, weeklyDay: 1, quiet: false, quietStart: '22:00', quietEnd: '06:00', criticalBypass: true, rules: defaultNotificationRules },
  reports: { period: 'all', chart: 'bar', granularity: 'month', exportMode: 'summary' },
  integrations: { emailProvider: '', emailSender: '', whatsappNumber: '', mapProvider: 'openstreetmap', syncClients: false, syncQuotes: false, syncCatalog: false, syncDevices: false },
  directory: { members: defaultMembers, shops: defaultShops, team: defaultFieldTeam, devices: [] as SettingsDevice[] },
  templates: defaultTemplates,
  quoteStatuses: ['Brouillon','Finalisé','Partagé','Accepté','Refusé','Expiré'].map(status => ({ status, visible: true, activity: status !== 'Brouillon' })),
  audit: [] as { at: string; author: string; sections: string[] }[],
}
export type WorkspaceSettings = typeof defaultWorkspaceSettings
export type CommissioningSettings = WorkspaceSettings['commissioning']
export const defaultPersonalSettings = { ...basePersonalSettings, inheritOrganization: true, phone: '', photo: '', language: 'fr', timezone: 'Africa/Kinshasa', dateFormat: 'short', powerUnit: 'W', energyUnit: 'kWh' }
export type PersonalSettings = typeof defaultPersonalSettings

/** Merge old schemas one field at a time; a new release never drops saved client values. */
export function mergeSettings<T>(defaults: T, value: unknown): T {
  if (Array.isArray(defaults)) return (Array.isArray(value) ? value : structuredClone(defaults)) as T
  if (defaults && typeof defaults === 'object') {
    const source = value && typeof value === 'object' ? value as Record<string, unknown> : {}
    return Object.fromEntries(Object.entries(defaults).map(([key, item]) => [key, mergeSettings(item, source[key])])) as T
  }
  return (typeof value === typeof defaults ? value : defaults) as T
}
const emailValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const imageValid = (value: string) => !value || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 2_800_000
export function commissioningSettingsError(settings: CommissioningSettings): string | undefined {
  const shape = settingsShapeError(defaultWorkspaceSettings.commissioning, settings, 'commissioning')
  if (shape) return shape
  if (typeof settings.defaultHasBox !== 'boolean') return 'Vérifiez les règles de mise en service.'
  if (!Number.isFinite(settings.graceDays) || settings.graceDays < 0 || settings.graceDays > 30) return 'Tolérance de retard : choisissez une valeur entre 0 et 30.'
  if (!settings.workingDays?.length || settings.workingDays.some(day => !Number.isInteger(day) || day < 0 || day > 6)) return 'Sélectionnez au moins un jour de travail.'
  if (!settings.slots?.length || settings.slots.some(slot => typeof slot !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d – ([01]\d|2[0-3]):[0-5]\d$/.test(slot) || slot.slice(0, 5) >= slot.slice(-5))) return 'Les créneaux doivent respecter HH:MM – HH:MM avec une fin après le début.'
  if (new Set(settings.slots).size !== settings.slots.length) return 'Les créneaux doivent être distincts.'
  const slots = [...settings.slots].sort()
  if (slots.some((slot, index) => index > 0 && slot.slice(0, 5) < slots[index - 1].slice(-5))) return 'Les créneaux de rendez-vous ne doivent pas se chevaucher.'
}
export function notificationRulesError(rules: NotificationRule[]): string | undefined {
  const shape = settingsShapeError(defaultNotificationRules, rules, 'notifications.rules')
  if (shape) return shape
  const ids = new Set(defaultNotificationRules.map(rule => rule.id))
  if (rules.length !== ids.size || new Set(rules.map(rule => rule.id)).size !== ids.size || rules.some(rule => !ids.has(rule.id))) return 'Conservez une règle unique pour chaque type de notification.'
  if (rules.some(rule => typeof rule.enabled !== 'boolean' || !rule.roles || !rule.channels || rule.roles.some(role => !['admin', 'shop-admin', 'sales', 'technician', 'reader'].includes(role)) || rule.channels.some(channel => !['app', 'email', 'sms', 'whatsapp'].includes(channel)) || rule.enabled && (!rule.roles.length || !rule.channels.length))) return 'Chaque notification active doit avoir au moins un destinataire et un canal valide.'
}
export function workspaceSettingsError(settings: WorkspaceSettings, managed = false): string | undefined {
  const shape = settingsShapeError(defaultWorkspaceSettings, settings)
  if (shape) return shape
  const base = baseSettingsError(settings, managed)
  if (base) return base
  const numeric: [number, number, number, string][] = [
    [settings.sizing.solarHours, 1, 12, 'Heures solaires'], [settings.sizing.performanceRatio, 10, 100, 'Rendement solaire'], [settings.sizing.batteryUsable, 10, 100, 'Capacité utile de la batterie'], [settings.sizing.panelWatts, 50, 1000, 'Puissance du panneau'], [settings.sizing.inverterMargin, 0, 100, 'Marge onduleur'],
    [settings.quotes.depositPercent, 0, 100, 'Apport initial'], [settings.quotes.minimumDeposit, 0, 1e8, 'Apport minimum'], [settings.quotes.annualInterest, 0, 100, 'Taux annuel'], [settings.quotes.vat, 0, 100, 'TVA'], [settings.quotes.capacityPercent, 1, 100, 'Seuil de capacité'], [settings.quotes.installationFee, 0, 1e8, 'Frais d’installation'], [settings.quotes.deliveryFee, 0, 1e8, 'Frais de livraison'], [settings.quotes.expiryWarningDays, 0, settings.quotes.validityDays, 'Alerte avant expiration'], [settings.quotes.extensionDays, 1, 365, 'Prolongation maximale'], [settings.quotes.draftExpiryDays, 0, 365, 'Expiration des brouillons'], [settings.quotes.archiveRefusedDays, 0, 3650, 'Archivage des refus'],
    [settings.monitoring.baselineDays, 1, 365, 'Historique de référence'], [settings.interventions.criticalHours, 1, 720, 'Délai critique'], [settings.interventions.highHours, 1, 720, 'Délai haute priorité'], [settings.interventions.normalHours, 1, 720, 'Délai normal'],
    [settings.documents.exchangeRate, .000001, 1000000, 'Taux de conversion'], [settings.quotes.warrantyYears, 0, 30, 'Garantie'], [settings.quotes.importantAmount, 0, 1e8, 'Seuil de devis important'],
  ]
  const invalid = numeric.find(([value, min, max]) => !Number.isFinite(value) || value < min || value > max)
  if (invalid) return `${invalid[3]} : choisissez une valeur entre ${invalid[1]} et ${invalid[2]}.`
  if (!settings.quotes.cashEnabled && !settings.quotes.planEnabled) return 'Activez au moins un mode de paiement.'
  if (settings.interventions.criticalHours > settings.interventions.highHours || settings.interventions.highHours > settings.interventions.normalHours) return 'Les délais doivent augmenter de Critique vers Haute puis Normale.'
  if (!['USD','CDF','EUR'].includes(settings.documents.currency) || !['USD','CDF','EUR'].includes(settings.organization.currency)) return 'Choisissez une devise disponible.'
  if (settings.organization.language !== 'fr' || settings.documents.language !== 'fr' || !['short','long'].includes(settings.organization.dateFormat) || !['W','kW'].includes(settings.organization.powerUnit) || !['Wh','kWh'].includes(settings.organization.energyUnit)) return 'Choisissez des préférences d’affichage disponibles.'
  if (!['cash','plan'].includes(settings.quotes.defaultMode) || !['all','30','90','year'].includes(settings.reports.period) || !['bar','pie'].includes(settings.reports.chart) || !['day','week','month'].includes(settings.reports.granularity) || !['summary','details'].includes(settings.reports.exportMode)) return 'Vérifiez les options de paiement et de rapport.'
  if (settings.documents.currency === 'USD' && settings.documents.exchangeRate !== 1) return 'Le taux USD doit être égal à 1.'
  if (!['-','/','_'].includes(settings.numbering.separator) || !['never','year','month'].includes(settings.numbering.reset)) return 'Vérifiez le format de numérotation.'
  if (settings.quotes.defaultMode === 'cash' ? !settings.quotes.cashEnabled : !settings.quotes.planEnabled) return 'Le mode de paiement par défaut doit être activé.'
  if (!settings.quotes.durations.length || settings.quotes.durations.some(n => !Number.isInteger(n) || n < 1 || n > 120) || !settings.quotes.durations.includes(settings.quotes.defaultDuration)) return 'La durée par défaut doit appartenir aux durées autorisées (1 à 120 mois).'
  if (!/^#[a-f\d]{6}$/i.test(settings.documents.color) || !settings.documents.brand.trim()) return 'Renseignez une identité de document et une couleur hexadécimale valides.'
  if (![settings.organization.logo, settings.documents.logo].every(imageValid)) return 'Logo invalide : PNG, JPEG ou WebP de 2 Mo maximum.'
  if (settings.organization.website && !/^https?:\/\/[^\s]+$/.test(settings.organization.website)) return 'Le site web doit commencer par https:// ou http://.'
  const commissioningIssue = commissioningSettingsError(settings.commissioning)
  if (commissioningIssue) return commissioningIssue
  for (const value of [settings.notifications.dailyTime, settings.notifications.quietStart, settings.notifications.quietEnd]) if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return 'Vérifiez les horaires des notifications.'
  if (settings.notifications.quiet && settings.notifications.quietStart === settings.notifications.quietEnd) return 'La période de silence doit avoir un début et une fin différents.'
  if (!managed && !settings.directory.members.some(m => m.role === 'admin' && m.status === 'active')) return 'Conservez au moins un administrateur actif.'
  const unique = (values: string[]) => new Set(values.map(v => v.trim().toLowerCase())).size === values.length
  if (!unique(settings.directory.members.map(m => m.email))) return 'Chaque membre doit avoir une adresse e-mail unique.'
  if (settings.directory.members.some(m => !m.name.trim() || !emailValid(m.email) || !['admin', 'shop-admin', 'sales', 'technician', 'reader'].includes(m.role) || !['active', 'suspended', 'pending'].includes(m.status) || !['organization', 'shop', 'assigned'].includes(m.scope) || m.role !== 'admin' && m.scope === 'organization' || !settings.directory.shops.some(s => s.id === m.shopId))) return 'Vérifiez le nom, le contact, le rôle et le shop de chaque membre. Le périmètre organisation est réservé aux administrateurs.'
  if (settings.directory.shops.some(s => !s.name.trim() || !s.code.trim() || !s.city.trim() || !s.province.trim() || s.email && !emailValid(s.email)) || !unique(settings.directory.shops.map(s => s.code))) return 'Chaque shop doit avoir un nom, une ville, une province et un code unique ; vérifiez les e-mails.'
  if ([...settings.directory.members,...settings.directory.team].some(p=>!imageValid(p.photo || ''))) return 'Vérifiez les photos de l’annuaire (PNG, JPEG ou WebP, 2 Mo maximum).'
  if (settings.directory.team.some(t=>t.shopId&&!settings.directory.shops.some(s=>s.id===t.shopId))) return 'Rattachez chaque technicien à un shop existant.'
  if (settings.directory.team.some(t => !t.name.trim() || !t.zones.length || !t.skills.length)) return 'Chaque technicien doit avoir un nom, une zone et une compétence.'
  if (settings.directory.team.some(t=>t.zones.some(z=>!z.trim()) || t.skills.some(s=>!['installation','production','consumption','integrity','communication'].includes(s)))) return 'Vérifiez les zones et les compétences des techniciens.'
  const devices = settings.directory.devices
  if (!unique(devices.map(d => d.id)) || !unique(devices.filter(d => d.installationId).map(d => d.installationId)) || devices.some(d => !d.id.trim())) return 'Une box et une installation ne peuvent avoir qu’une seule association active.'
  if (settings.templates.some(t => !t.name.trim() || !['quote','order','commissioning','intervention'].includes(t.kind) || !['all','individual','business'].includes(t.audience) || !['all','cash','plan'].includes(t.payment) || !Number.isInteger(t.publishedVersion) || t.publishedVersion < 0 || t.fields.some(f => !documentFields.includes(f)) || t.publishedFields.some(f=>!documentFields.includes(f)))) return 'Vérifiez le nom, le contexte et les champs des modèles.'
  if (settings.notifications.weeklyDay < 0 || settings.notifications.weeklyDay > 6 || !Number.isInteger(settings.notifications.weeklyDay)) return 'Choisissez un jour de résumé valide.'
  if (!unique(settings.templates.map(t=>t.id)) || !unique(settings.directory.members.map(t=>t.id)) || !unique(settings.directory.shops.map(t=>t.id)) || !unique(settings.directory.team.map(t=>t.id))) return 'Les identifiants des fiches doivent être uniques.'
  const notificationIssue = notificationRulesError(settings.notifications.rules)
  if (notificationIssue) return notificationIssue
  if (settings.audit.some(e=>!e || typeof e.at!=='string' || typeof e.author!=='string' || !Array.isArray(e.sections) || e.sections.some(s=>typeof s!=='string'))) return 'Historique de configuration invalide.'
  if (settings.quoteStatuses.length !== 6 || !unique(settings.quoteStatuses.map(s=>s.status)) || settings.quoteStatuses.some(s=>!['Brouillon','Finalisé','Partagé','Accepté','Refusé','Expiré'].includes(s.status))) return 'Conservez les six statuts existants du devis.'
  if (!settings.templates.some(t => t.kind === 'quote' && t.active && t.publishedVersion > 0)) return 'Conservez un modèle de devis publié et actif.'
  if (Object.values(settings.numbering).some(v => typeof v === 'number' && (!Number.isSafeInteger(v) || v < 1 || v > 999999999))) return 'Les séquences doivent être des entiers positifs inférieurs à un milliard.'
  if (![settings.numbering.quotePrefix, settings.numbering.orderPrefix, settings.numbering.commissioningPrefix, settings.numbering.interventionPrefix].every(p => /^[A-Za-z0-9]{1,12}$/.test(p))) return 'Les préfixes contiennent 1 à 12 lettres ou chiffres.'
}

export function paymentExample(base: number, settings: WorkspaceSettings) {
  const q = settings.quotes
  const subtotal = base * settings.documents.exchangeRate + (q.installationIncluded ? 0 : q.installationFee) + (q.deliveryIncluded ? 0 : q.deliveryFee)
  return financePayment(subtotal,q)
}
export function financePayment(subtotal: number, q: WorkspaceSettings['quotes']) {
  const total = Math.round(subtotal * (q.pricesIncludeVat ? 1 : 1 + q.vat / 100) * 100) / 100
  const deposit = Math.min(total, Math.max(total * q.depositPercent / 100, q.minimumDeposit))
  const principal = total - deposit, rate = q.annualInterest / 1200
  const monthly = principal === 0 ? 0 : rate ? principal * rate / (1 - Math.pow(1 + rate, -q.defaultDuration)) : principal / q.defaultDuration
  const roundedMonthly = Math.round(monthly * 100) / 100
  const totalPayable = Math.round((deposit + monthly * q.defaultDuration) * 100) / 100
  return { subtotal, total, deposit, monthly: roundedMonthly, totalPayable, lastMonthly: Math.round((totalPayable - deposit - roundedMonthly * (q.defaultDuration - 1)) * 100) / 100, duration: q.defaultDuration }
}
export function documentNumber(settings: WorkspaceSettings, kind: 'quote' | 'order' | 'commissioning' | 'intervention', sequence: number, date: string, shopCode = '') {
  const p = settings.numbering
  return [p[`${kind}Prefix`], p.includeShop ? shopCode || 'SHOP' : '', p.includeYear ? date.slice(0, 4) : '', p.includeMonth ? date.slice(5, 7) : '', String(sequence).padStart(5, '0')].filter(Boolean).join(p.separator)
}
export function renderMessage(template: string, values: Record<string, string>) { return template.replace(/\{\{\s*([\w_]+)\s*\}\}/g, (match, key: string) => values[key] ?? match) }

/** Reject malformed imports before merging; optional missing fields support older versions. */
export function settingsShapeError(defaults: unknown, value: unknown, path = ''): string | undefined {
  if (value === undefined) return undefined
  if (Array.isArray(defaults)) {
    if (!Array.isArray(value) || value.length > 1000) return `Liste invalide : ${path}.`
    return defaults.length ? value.map(item => settingsShapeError(defaults[0], item, path)).find(Boolean) : undefined
  }
  if (defaults && typeof defaults === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return `Rubrique invalide : ${path}.`
    return Object.entries(defaults).map(([key,item]) => settingsShapeError(item,(value as Record<string,unknown>)[key],path?path+'.'+key:key)).find(Boolean)
  }
  if (typeof value !== typeof defaults || typeof value === 'number' && !Number.isFinite(value)) return `Valeur invalide : ${path}.`
}

export function personalSettingsError(value: PersonalSettings, managed = false) {
  const shape = settingsShapeError(defaultPersonalSettings,value)
  if (shape) return shape
  if (!value.name.trim() || (!managed || value.email) && !emailValid(value.email)) return 'Renseignez un nom et un e-mail valides dans Mon compte.'
  if (!imageValid(value.photo)) return 'Photo invalide : PNG, JPEG ou WebP de 2 Mo maximum.'
  if (!['Africa/Kinshasa','Africa/Lubumbashi'].includes(value.timezone) || !['W','kW'].includes(value.powerUnit) || !['Wh','kWh'].includes(value.energyUnit) || !['short','long'].includes(value.dateFormat) || value.language !== 'fr') return 'Vérifiez vos préférences personnelles.'
}
