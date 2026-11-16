import { readWorkspaceSettings } from '../settings/data'
import { commissioningDate } from '../../domain/commissioning'
import { installationRecords } from '../installations'
import { readCommissions, readTickets } from '../operations'
import { readQuotesForOverview } from '../quotes'
import { buildReportRows } from '../../domain/reports'
import { authorizeReportRows, type ReportPrincipal } from '../../domain/report-access'
import { attachDemoReportOwnership } from './report-directory'

export const readReportRows = (principal: ReportPrincipal) => authorizeReportRows(attachDemoReportOwnership(buildReportRows({ quotes: readQuotesForOverview(), commissions: readCommissions(), installations: installationRecords, tickets: readTickets() }, commissioningDate(new Date().toISOString(), readWorkspaceSettings().organization.timezone), readWorkspaceSettings().commissioning.graceDays)), principal)
