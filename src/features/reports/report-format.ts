import type { ReportMetric } from '../../domain/reports'

const reportUnits = { number: '', percent: ' %', usd: ' $', hours: ' h' }

export function formatReportMetric({ value, unit }: ReportMetric) {
  return value === null ? 'Non mesuré' : value.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + reportUnits[unit]
}
