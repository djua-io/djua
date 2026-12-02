import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { availableShopAdministrators, canManageUsers, visibleShops } from '../../domain/identity-access'
import { CreationPage } from '../../shared/ui'
import { CreateOrganization, CreateUser, InvitationPreview, ShopEditor } from './AccessForms'
import { useAccessSession } from './AccessSession'
import { shopUsersPath } from './access-navigation'
import type { InvitationReceipt } from './access-repository'

export function OrganizationCreationPage() {
  const { user } = useAccessSession()
  const navigate = useNavigate()
  const [receipts, setReceipts] = useState<InvitationReceipt[]>([])
  if (user?.role !== 'platform-admin') return null
  const back = () => navigate('/parametres?section=organizations', { replace: true })

  return receipts.length
    ? <InvitationPreview receipts={receipts} backLabel="Retour aux organisations" onClose={back} />
    : <CreateOrganization onClose={back} onCreated={setReceipts} />
}

export function UserCreationPage() {
  const { user, data } = useAccessSession()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [receipts, setReceipts] = useState<InvitationReceipt[]>([])
  if (!user || !canManageUsers(user)) return null

  const organizationId = user.role === 'platform-admin' ? params.get('organization') : user.organizationId
  const organization = data.organizations.find(item => item.id === organizationId && item.active)
  const requestedShop = params.get('shop')
  const shop = visibleShops(user, data).find(item => item.id === requestedShop && item.organizationId === organizationId)
  const lockToShop = user.role === 'admin' && params.get('origine') === 'shop'
  const search = new URLSearchParams()
  if (user.role === 'platform-admin') search.set('section', 'access')
  if (user.role === 'platform-admin' && organization) search.set('organization', organization.id)
  if (shop) search.set('shop', shop.id)
  const backLabel = lockToShop && shop ? 'Retour aux agents du shop' : user.role === 'admin' ? 'Retour aux shops' : user.role === 'shop-admin' ? 'Retour aux agents' : 'Retour aux utilisateurs'
  const back = () => {
    if (lockToShop && shop) navigate('/shops/' + encodeURIComponent(shop.id) + '?tab=agents', { replace: true })
    else if (user.role === 'admin') navigate('/shops', { replace: true })
    else navigate({ pathname: user.role === 'shop-admin' ? shopUsersPath : '/parametres', search: search.toString() }, { replace: true })
  }

  if (receipts.length) return <InvitationPreview receipts={receipts} backLabel={backLabel} onClose={back} />
  if (!organization || (lockToShop && !shop?.active)) return <CreationPage title="Créer un utilisateur" backLabel={backLabel} onBack={back}>
    <p className="accessError" role="alert">L’organisation ou le shop sélectionné est indisponible.</p>
  </CreationPage>
  return <CreateUser actor={user} data={data} organizationId={organization.id} initialShopId={shop?.active ? shop.id : undefined}
    lockToShop={lockToShop} backLabel={backLabel} onClose={back} onCreated={setReceipts} />
}

export function ShopCreationPage() {
  const { user, data } = useAccessSession()
  const navigate = useNavigate()
  if (user?.role !== 'admin') return null
  return <ShopEditor administrators={availableShopAdministrators(user, data)} onClose={() => navigate('/shops', { replace: true })}
    onSaved={shop => navigate('/shops/' + encodeURIComponent(shop.id), { replace: true, state: { created: true } })} />
}
