import type { OperationalReportModule, ReportRow } from '../../domain/reports'
import { InstallationKpis } from '../installations'
import { CommissioningKpis, InterventionKpis } from '../operations'
import { QuoteKpis } from '../quotes'

export function ReportActivityKpis({ module, rows }: { module: OperationalReportModule; rows: ReportRow[] }) {
  switch (module) {
    case 'quotes': return <QuoteKpis quotes={rows.map(row => ({ status: row.status, amount: row.amount ?? 0 }))} />
    case 'commissioning': return <CommissioningKpis statuses={rows.map(row => row.status)} />
    case 'installations': return <InstallationKpis statuses={rows.map(row => row.installationStatus)} />
    case 'interventions': return <InterventionKpis tickets={rows} />
  }
}
