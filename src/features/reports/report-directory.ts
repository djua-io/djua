import type { ReportPrincipal, ReportRole, ReportShop } from '../../domain/report-access'
import type { ReportRow } from '../../domain/reports'
import { demoTechnicianIdentity, workspaceShopId } from '../../domain/workspace-access'
import { isDemoWorkspace, workspaceActor } from '../access/workspace'
import { installationShop } from '../installations'

export function reportPrincipal(): ReportPrincipal {
  const actor = workspaceActor()
  if (!actor?.organizationId || actor.role === 'platform-admin' || actor.status !== 'active' || actor.mustChangePassword) {
    return { role: 'sales', organizationId: '', userId: '', shopIds: [] }
  }
  return {
    role: actor.role satisfies ReportRole, organizationId: actor.organizationId, userId: actor.id,
    shopIds: actor.shopIds.map(workspaceShopId), technicianId: actor.role === 'technician' ? actor.id : undefined,
  }
}

export function attachReportScope(rows: ReportRow[], principal: ReportPrincipal, shops: ReportShop[]) {
  const shopNames = new Map(shops.map(shop => [shop.id, shop]))
  const technician = isDemoWorkspace() ? demoTechnicianIdentity : (id: string) => id
  return rows.map(row => {
    const shopId = workspaceShopId(row.shopId) || (row.module === 'installations' ? installationShop(row.id, principal.organizationId) : '')
    const shop = shopNames.get(shopId)
    return { ...row, organizationId: principal.organizationId, shopId, shopName: shop?.name, city: shop?.city, province: shop?.province,
      technicianId: technician(row.technicianId), installerId: row.installerId && technician(row.installerId), installerIds: row.installerIds?.map(technician) }
  })
}
