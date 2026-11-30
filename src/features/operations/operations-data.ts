import { workspacePersonName } from '../access/workspace'
import {readWorkspaceSettings} from '../settings/data'
import type { CommissioningRecord, CommissioningStatus } from '../../domain/commissioning'
import type { InterventionTicket, MonitoringIncident } from '../../domain/interventions'
import { getKnownInstallationCoordinates, installationRecords } from '../installations'

export function operationDate(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export function formatOperationDate(value: string) {
  return value ? new Intl.DateTimeFormat('fr-FR', readWorkspaceSettings().organization.dateFormat==='long'?{day:'numeric',month:'long',year:'numeric',timeZone:readWorkspaceSettings().organization.timezone}:{day:'2-digit',month:'2-digit',year:'numeric',timeZone:readWorkspaceSettings().organization.timezone}).format(new Date(value.length === 10 ? value + 'T12:00:00' : value)) : 'À définir'
}
export const historyEntry = (action: string, author = workspacePersonName()) => ({ at: new Date().toISOString(), author, action })

export function demoCommissions(): CommissioningRecord[] {
  const rows: [string, string, string, string, CommissioningStatus, string, number][] = [
    ['00124', 'Maison Bolingo', 'Gombe', 'Avenue de la Justice', 'À planifier', '', 0],
    ['00123', 'Pharmacie Espoir', 'Gombe', 'Boulevard du 30 Juin', 'Planifiée', 'TECH-01', 1],
    ['00122', 'Alain Mukendi', 'Ngaliema', 'Quartier Joli Parc', 'Planifiée', 'TECH-02', 0],
    ['00121', 'Centre médical Lumière', 'Limete', '12e Rue, Limete', 'Planifiée', 'TECH-04', -1],
    ['00120', 'Résidence Mavungu', 'Gombe', 'Avenue du Fleuve', 'Planifiée', 'TECH-01', -2],
    ['00119', 'Atelier Nzambe', 'Ngaliema', 'Avenue de l’École', 'Terminée', 'TECH-02', -3],
    ['00118', 'École Saint-Paul', 'Kintambo', 'Avenue Kasa-Vubu', 'Planifiée', 'TECH-03', -1],
  ]
  return rows.map(([number, client, zone, address, status, technicianId, offset]) => ({
    id: `MES-2026-${number}`, installationId: `INS-${String(Number(number) + 1100).padStart(5, '0')}`, quoteId: `OE-2026-01${number.slice(-3)}`, client,
    phone: '+243 81 000 2400', address: `${address}, ${zone}`, zone, kit: '2,4 kWc · 5 kWh · 3 kVA', status, technicianId,
    scheduledDate: status === 'À planifier' ? '' : operationDate(offset), latitude: status === 'À planifier' ? '' : '-4.3252', longitude: status === 'À planifier' ? '' : '15.3222',
    hasBox: true, boxId: status === 'Terminée' ? `DJB-${Number(number) + 1100}` : '',
    checks: status === 'Terminée' ? ['equipment', 'tests', 'handover', 'record'] : [],
    note: '', holdReason: '', evidence: [],
    history: [{ at: new Date(operationDate(-4) + 'T09:00:00').toISOString(), author: 'Chris M.', action: 'Dossier créé depuis un devis accepté.' }, { at: new Date(operationDate(Math.min(offset, 0)) + 'T10:00:00').toISOString(), author: 'Équipe terrain', action: `Statut : ${status}.` }],
  }))
}

const incident = (installationId: string, data: Pick<MonitoringIncident, 'id' | 'category' | 'problem' | 'measurement' | 'hypothesis' | 'priority'>): MonitoringIncident => {
  const installation = installationRecords.find(item => item.id === installationId)!
  const position = getKnownInstallationCoordinates(installationId)
  return { ...data, installationId, client: installation.client, phone: installation.phone || '', address: installation.address, zone: installation.location, latitude: position ? String(position[0]) : '', longitude: position ? String(position[1]) : '', detectedAt: new Date(operationDate(-1) + 'T08:30:00').toISOString() }
}
export function demoIncidents(): MonitoringIncident[] {
  return [
    incident('INS-00841', { id: 'ALT-00841-P', category: 'production', problem: 'Production solaire insuffisante', measurement: '3,1 kWh mesurés contre 4,8 kWh habituellement.', hypothesis: 'Ombrage ou connexion à contrôler sur place ; cause à confirmer.', priority: 'Haute' }),
    incident('INS-00912', { id: 'ALT-00912-I', category: 'integrity', problem: 'Position et intégrité à vérifier', measurement: 'Boîtier hors zone autorisée et kit signalé dégradé.', hypothesis: 'Déplacement ou déconnexion possible ; contrôle terrain nécessaire.', priority: 'Critique' }),
    incident('INS-01024', { id: 'ALT-01024-C', category: 'communication', problem: 'Absence de communication', measurement: 'Aucune donnée reçue depuis plus de 24 h.', hypothesis: 'Connectivité GSM ou alimentation de la box à vérifier.', priority: 'Haute' }),
    incident('INS-01108', { id: 'ALT-01108-C', category: 'consumption', problem: 'Consommation inhabituelle', measurement: '180 W mesurés contre 320 W habituellement.', hypothesis: 'Changement d’usage possible ; à confirmer avec le client.', priority: 'Normale' }),
    incident('INS-00841', { id: 'ALT-00841-I', category: 'integrity', problem: 'Batterie non connectée', measurement: 'La box signale une batterie non connectée.', hypothesis: 'Connexion ou capteur à contrôler ; cause non confirmée.', priority: 'Haute' }),
    incident('INS-00912', { id: 'ALT-00912-C', category: 'consumption', problem: 'Consommation supérieure à l’habitude', measurement: '780 W mesurés contre 320 W habituellement.', hypothesis: 'Appareil supplémentaire ou usage prolongé possible.', priority: 'Haute' }),
  ]
}
export function demoTickets(): InterventionTicket[] {
  const incidents = demoIncidents()
  return [0, 1, 2, 3, 5].map((index, position) => ({
    ...incidents[index], ticketId: `INT-2026-00${187 - position}`, status: (['Intervention planifiée', 'En cours', 'En attente', 'Résolu', 'Nouveau'] as const)[position],
    technicianId: ['TECH-01', 'TECH-02', '', 'TECH-04', ''][position], mode: index === 3 ? 'À distance' : 'Sur site', scheduledDate: index < 2 ? operationDate(index === 0 ? 1 : 0) : '',
    note: '', cause: index === 3 ? 'Usage réduit confirmé par le client.' : '', solution: index === 3 ? 'Vérification à distance effectuée avec le client. Aucun défaut confirmé.' : '',
    holdReason: index === 2 ? 'Aucun technicien disponible en communication dans la zone de Kintambo.' : '', closureVerified: false, evidence: [],
    history: [
      { at: incidents[index].detectedAt, author: 'Monitoring', action: 'Ticket créé depuis l’alerte ' + incidents[index].id + '.' },
      ...(index === 3 ? [{ at: new Date(Date.parse(incidents[index].detectedAt) + 2 * 3600000).toISOString(), author: 'David Nkosi', action: 'Statut : Résolu.' }] : []),
    ],
  }))
}
