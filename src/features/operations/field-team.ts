import type { FieldTechnician } from '../../domain/field-operations'

export const fieldTeam: FieldTechnician[] = [
  { id: 'TECH-01', name: 'Amina Kabongo', zones: ['Gombe', 'Limete'], skills: ['installation', 'production', 'consumption'], available: true },
  { id: 'TECH-02', name: 'Joël Mbuyi', zones: ['Ngaliema', 'Gombe'], skills: ['installation', 'integrity'], available: true },
  { id: 'TECH-03', name: 'Clarisse Lutete', zones: ['Kintambo', 'Lemba'], skills: ['installation', 'communication'], available: false },
  { id: 'TECH-04', name: 'David Nkosi', zones: ['Limete', 'Ngaliema'], skills: ['installation', 'communication', 'consumption'], available: true },
]
export const technicianName = (id: string) => fieldTeam.find(person => person.id === id)?.name || 'Non affecté'
