import { ClipboardCheck, FileText, SolarPanel, Wrench } from 'lucide-react'
import type { DashboardOverview } from '../../domain/dashboard'
import { KpiCard, KpiGrid } from '../../shared/ui'

export function DashboardMetrics({ overview }: { overview: DashboardOverview }) {
  return <KpiGrid label="Vue d’ensemble des quatre activités">
    <KpiCard icon={FileText} tone="orange" label="Devis" value={overview.quotesToFollow.length} description={'À suivre · '+overview.sharedQuotes+' partagés · '+overview.draftQuotes+' brouillon'+(overview.draftQuotes>1?'s':'')} />
    <KpiCard icon={ClipboardCheck} tone="blue" label="Mise en service" value={overview.commissionsOpen.length} description={'Dossiers ouverts · '+overview.commissionsToPlan+' à planifier · '+overview.commissionsToValidate+' à valider'} />
    <KpiCard icon={SolarPanel} tone="green" label="Parc solaire" value={overview.installationsToCheck.length} description={'À vérifier · '+overview.criticalInstallations+' critique'+(overview.criticalInstallations>1?'s':'')+' · '+overview.installationsWithoutData+' sans données'} />
    <KpiCard icon={Wrench} tone="amber" label="Interventions" value={overview.ticketsOpen.length} description={'Ouvertes · '+overview.unassignedTickets+' à affecter · '+overview.criticalTickets+' critique'+(overview.criticalTickets>1?'s':'')} />
  </KpiGrid>
}
