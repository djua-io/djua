import { ClipboardCheck, FileText, Package, SolarPanel, Wrench, type LucideIcon } from 'lucide-react'
import { KpiCard, KpiGrid, type KpiTone } from '../../shared/ui'
import type { ReportMetric, ReportModule } from '../../domain/reports'
import { formatReportMetric } from './report-format'

export const reportModulePresentation: Record<ReportModule, { icon: LucideIcon; tone: KpiTone; color: string }> = {
  quotes: { icon: FileText, tone: 'orange', color: '#FF5A00' },
  commissioning: { icon: ClipboardCheck, tone: 'blue', color: '#2478E8' },
  installations: { icon: SolarPanel, tone: 'green', color: '#00A65A' },
  interventions: { icon: Wrench, tone: 'amber', color: '#D58A00' },
  kits: { icon: Package, tone: 'purple', color: '#7351B5' },
}

export function ReportMetricCards({ metrics, label = 'Indicateurs du rapport' }: { metrics: ReportMetric[]; label?: string }) {
  return <KpiGrid label={label} columns={metrics.length === 5 ? 5 : 4}>{metrics.map(metric => {
    const { icon, tone } = reportModulePresentation[metric.module]
    return <KpiCard key={metric.id} icon={icon} tone={tone} label={metric.label} value={formatReportMetric(metric)} description={metric.detail} />
  })}</KpiGrid>
}
