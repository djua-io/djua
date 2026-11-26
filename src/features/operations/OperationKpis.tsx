import { CalendarClock, CircleCheck, ClipboardList, FolderClock, Rocket, UsersRound, Wrench } from 'lucide-react'
import { KpiCard, KpiGrid } from '../../shared/ui'

export function CommissioningKpis({ statuses }: { statuses: readonly string[] }) {
  const count = (status: string) => statuses.filter(value => value === status).length

  return <KpiGrid label="Indicateurs de mise en service">
    <KpiCard icon={FolderClock} tone="orange" label="À planifier" value={count('À planifier')} description="Dossiers à organiser" />
    <KpiCard icon={UsersRound} tone="blue" label="Planifiées" value={count('Planifiée')} description="Rendez-vous à venir ou aujourd’hui" />
    <KpiCard icon={CalendarClock} tone="amber" label="En retard" value={count('En retard')} description="Date prévue dépassée" />
    <KpiCard icon={Rocket} tone="green" label="Terminées" value={count('Terminée')} description="Installations confirmées" />
  </KpiGrid>
}

export function InterventionKpis({ tickets }: { tickets: readonly { status: string; technicianId: string; priority?: string }[] }) {
  const opened = tickets.filter(ticket => !['Clôturé', 'Résolu'].includes(ticket.status))

  return <KpiGrid label="Indicateurs des interventions">
    <KpiCard icon={ClipboardList} tone="orange" label="Tickets ouverts" value={opened.length} description={`${opened.filter(ticket => ticket.priority === 'Critique').length} en priorité critique`} />
    <KpiCard icon={UsersRound} tone="amber" label="À affecter" value={opened.filter(ticket => !ticket.technicianId).length} description="En attente d’un responsable" />
    <KpiCard icon={Wrench} tone="blue" label="En cours" value={tickets.filter(ticket => ticket.status === 'En cours').length} description="Prises en charge actives" />
    <KpiCard icon={CircleCheck} tone="green" label="À clôturer" value={tickets.filter(ticket => ticket.status === 'Résolu').length} description="Résolutions à vérifier" />
  </KpiGrid>
}
