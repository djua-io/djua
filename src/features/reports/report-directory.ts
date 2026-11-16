import type { ReportPrincipal, ReportRole } from '../../domain/report-access'
import type { ReportRow } from '../../domain/reports'
import { shopDirectory } from '../settings/directory'

export function demoReportPrincipal(role: ReportRole): ReportPrincipal {
  return { role, organizationId: 'orange-cd', userId: 'USER-CHRIS', shopIds: role === 'technician' ? ['shop-gombe', 'shop-limete', 'shop-matete'] : ['shop-gombe'], technicianId: role === 'technician' ? 'TECH-02' : undefined }
}

// Explicit demonstration assignments, not geography-based access rules.
const ownership: Record<string, [string, string]> = {
  'OE-2026-00847': ['shop-gombe', 'USER-CHRIS'], 'OE-2026-00851': ['shop-gombe', 'USER-GRACE'], 'OE-2026-00852': ['shop-limete', 'USER-ALINE'],
  'OE-2026-00839': ['shop-gombe', 'USER-CHRIS'], 'OE-2026-00838': ['shop-limete', 'USER-ALINE'], 'OE-2026-00833': ['shop-matete', 'USER-PATRICK'], 'OE-2026-00824': ['shop-matete', 'USER-PATRICK'],
  'INS-00482': ['shop-gombe', 'USER-CHRIS'], 'INS-00841': ['shop-gombe', 'USER-GRACE'], 'INS-00912': ['shop-limete', 'USER-ALINE'], 'INS-01024': ['shop-matete', 'USER-PATRICK'], 'INS-01108': ['shop-gombe', 'USER-CHRIS'],
  'MES-2026-00124': ['shop-gombe', 'USER-CHRIS'], 'MES-2026-00123': ['shop-gombe', 'USER-GRACE'], 'MES-2026-00122': ['shop-limete', 'USER-ALINE'], 'MES-2026-00121': ['shop-limete', 'USER-ALINE'],
  'MES-2026-00120': ['shop-gombe', 'USER-CHRIS'], 'MES-2026-00119': ['shop-matete', 'USER-PATRICK'], 'MES-2026-00118': ['shop-matete', 'USER-PATRICK'],
}

export function attachDemoReportOwnership(rows: ReportRow[]): ReportRow[] {
  return rows.map(row => {
    const assignment = (row.quoteId && ownership[row.quoteId]) || (row.installationId && ownership[row.installationId]) || ownership[row.id]
    const shop = shopDirectory.find(item => item.id === (row.shopId || assignment?.[0]))
    return { ...row, organizationId: 'orange-cd', shopId: shop?.id, shopName: shop?.name, city: shop?.city, province: shop?.province, salesRepresentativeId: row.salesRepresentativeId || assignment?.[1] }
  })
}
