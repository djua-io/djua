import type { FieldTechnician } from '../../domain/field-operations'
import { identityName } from '../../domain/identity-access'
import { demoTechnicianIdentity, workspaceShopId } from '../../domain/workspace-access'
import { isDemoWorkspace, workspaceActor, workspaceMembers, workspaceShops } from '../access/workspace'
import { readWorkspaceSettings } from '../settings/data'

export function readFieldTeam(shopId?: string): FieldTechnician[] {
  const actor = workspaceActor(), profiles = readWorkspaceSettings().directory.team
  if (!actor) return profiles
  const shops = workspaceShops(actor).filter(shop => !shopId || shop.id === shopId)
  return workspaceMembers().filter(member => member.role === 'technician' && member.status === 'active' && !member.mustChangePassword)
    .flatMap(member => {
      const shop = shops.find(item => member.shopIds.includes(item.id))
      if (!shop) return []
      const profile = profiles.find(item => item.id === member.id || isDemoWorkspace(actor) && demoTechnicianIdentity(item.id) === member.id)
      return [{ id: member.id, name: identityName(member), shopId: shop.id, zones: profile?.zones || [shop.commune], skills: profile?.skills || ['installation'], available: profile?.available ?? true, photo: profile?.photo }]
    })
}

export function technicianName(id: string) {
  const member = workspaceMembers().find(user => user.id === (isDemoWorkspace() ? demoTechnicianIdentity(id) : id))
  if (member) return identityName(member)
  return readWorkspaceSettings().directory.team.find(person => person.id === id && (!person.shopId || !workspaceActor() || workspaceShops().some(shop => shop.id === workspaceShopId(person.shopId))))?.name || 'Non affecté'
}
