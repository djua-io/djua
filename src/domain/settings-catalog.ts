import type { FieldTechnician } from './field-operations'

export type SettingsMember = { id: string; name: string; email: string; phone: string; photo?: string; role: 'admin' | 'shop-admin' | 'sales' | 'technician' | 'reader'; shopId: string; status: 'active' | 'suspended' | 'pending'; scope: 'organization' | 'shop' | 'assigned' }
export type SettingsShop = { id: string; organizationId: string; code: string; name: string; city: string; province: string; commune: string; manager: string; address: string; phone: string; email: string; hours: string; active: boolean; commercials: number; technicians: number }
export type SettingsDevice = { id: string; installationId: string; serial: string; model: string; firmware: string; registeredAt: string; notes: string }
export type DocumentTemplate = { id: string; name: string; kind: 'quote' | 'order' | 'commissioning' | 'intervention'; audience: 'all' | 'individual' | 'business'; payment: 'all' | 'cash' | 'plan'; version: number; publishedVersion: number; active: boolean; fields: string[]; publishedFields: string[]; updatedAt: string }
export type NotificationRule = { id: string; label: string; group: 'quotes' | 'commissioning' | 'monitoring' | 'interventions'; enabled: boolean; roles: string[]; channels: string[] }
export const memberRoles = { admin: 'Administrateur', 'shop-admin': 'Responsable de shop', sales: 'Commercial', technician: 'Technicien', reader: 'Lecture seule' }
export const documentFields = ['client', 'address', 'system', 'equipment', 'services', 'payment', 'salesRepresentative', 'dates']
export const documentFieldLabels: Record<string, string> = { client: 'Informations client', address: 'Adresse', system: 'Système recommandé', equipment: 'Équipements', services: 'Services et accessoires', payment: 'Modalités de paiement', salesRepresentative: 'Commercial', dates: 'Dates' }
export const defaultShops: SettingsShop[] = [
  ['shop-gombe', 'GOM', 'Shop Gombe', 'Kinshasa', 'Kinshasa', 'Gombe', 'Jean Mulumba', '6', '4'],
  ['shop-limete', 'LIM', 'Shop Limete', 'Kinshasa', 'Kinshasa', 'Limete', 'Aline Banza', '4', '3'],
  ['shop-matete', 'MAT', 'Shop Matete', 'Kinshasa', 'Kinshasa', 'Matete', 'Patrick Nsakala', '3', '2'],
  ['shop-kisangani', 'KIS', 'Shop Kisangani', 'Kisangani', 'Tshopo', 'Makiso', 'Grace Mputu', '5', '3'],
].map(([id, code, name, city, province, commune, manager, commercials, technicians]) => ({ id, code, name, city, province, commune, manager, commercials: Number(commercials), technicians: Number(technicians), organizationId: 'orange-cd', address: '', phone: '', email: '', hours: 'Lun – Sam, 08:00 – 18:00', active: true }))
export const defaultMembers: SettingsMember[] = [
  { id: 'USER-01', name: 'Chris M.', email: 'chris.m@orange-energie.cd', phone: '', role: 'admin', shopId: 'shop-gombe', status: 'active', scope: 'organization' },
  { id: 'USER-02', name: 'Grace N.', email: 'grace.n@orange-energie.cd', phone: '', role: 'sales', shopId: 'shop-gombe', status: 'active', scope: 'assigned' },
  { id: 'USER-03', name: 'Patrick D.', email: 'patrick.d@orange-energie.cd', phone: '', role: 'technician', shopId: 'shop-limete', status: 'active', scope: 'assigned' },
  { id: 'USER-04', name: 'Jean M.', email: 'jean.m@orange-energie.cd', phone: '', role: 'sales', shopId: 'shop-matete', status: 'pending', scope: 'assigned' },
]
export const defaultFieldTeam: FieldTechnician[] = [
  { id: 'TECH-01', shopId:'shop-gombe', name: 'Amina Kabongo', zones: ['Gombe', 'Limete'], skills: ['installation', 'production', 'consumption'], available: true },
  { id: 'TECH-02', shopId:'shop-limete', name: 'Joël Mbuyi', zones: ['Ngaliema', 'Gombe'], skills: ['installation', 'integrity'], available: true },
  { id: 'TECH-03', shopId:'shop-matete', name: 'Clarisse Lutete', zones: ['Kintambo', 'Lemba'], skills: ['installation', 'communication'], available: false },
  { id: 'TECH-04', shopId:'shop-limete', name: 'David Nkosi', zones: ['Limete', 'Ngaliema'], skills: ['installation', 'communication', 'consumption'], available: true },
]
export const defaultNotificationRules: NotificationRule[] = [
  ['critical', 'Installation critique', 'monitoring'], ['production', 'Production anormale', 'monitoring'], ['consumption', 'Consommation anormale', 'monitoring'], ['communication', 'Communication interrompue', 'monitoring'], ['movement', 'Déplacement détecté', 'monitoring'],
  ['reminder', 'Relance à effectuer', 'quotes'], ['viewed', 'Devis consulté', 'quotes'], ['accepted', 'Devis accepté', 'quotes'], ['refused', 'Devis refusé', 'quotes'], ['expired', 'Devis expiré', 'quotes'],
  ['commission-planned', 'Installation planifiée', 'commissioning'], ['commission-late', 'Installation en retard', 'commissioning'], ['commission-done', 'Installation terminée', 'commissioning'],
  ['ticket-assigned', 'Ticket affecté', 'interventions'], ['ticket-planned', 'Intervention planifiée', 'interventions'], ['ticket-resolved', 'Ticket résolu', 'interventions'], ['ticket-closed', 'Ticket clôturé', 'interventions'],
].map(([id, label, group]) => ({ id, label, group: group as NotificationRule['group'], enabled: true, roles: group === 'quotes' ? ['sales', 'shop-admin'] : ['admin', 'technician'], channels: ['app'] }))
export const defaultTemplates: DocumentTemplate[] = [
  ['quote-individual', 'Devis client standard', 'quote', 'individual'], ['quote-business', 'Devis entreprise', 'quote', 'business'], ['order', 'Bon de commande', 'order', 'all'], ['commissioning', 'Fiche de mise en service', 'commissioning', 'all'], ['intervention', 'Rapport d’intervention', 'intervention', 'all'],
].map(([id, name, kind, audience]) => ({ id, name, kind: kind as DocumentTemplate['kind'], audience: audience as DocumentTemplate['audience'], payment: 'all', version: 1, publishedVersion: 1, active: true, fields: [...documentFields], publishedFields: [...documentFields], updatedAt: '' }))
