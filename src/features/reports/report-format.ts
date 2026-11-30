import type { ReportMetric } from '../../domain/reports'

const reportUnits = { number: '', percent: ' %', usd: ' $', hours: ' h' }

export function formatReportMetric({ value, unit, module }: ReportMetric) {
  return value === null ? 'Non mesuré' : value.toLocaleString('fr-FR', { maximumFractionDigits: module === 'kits' && unit === 'usd' ? 2 : 1 }) + reportUnits[unit]
}
