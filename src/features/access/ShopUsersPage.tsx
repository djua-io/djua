import { AccessSettingsPanel } from './AccessSettingsPanel'
import { useAccessSession } from './AccessSession'

export function ShopUsersPage() {
  const { user, data } = useAccessSession()
  if (user?.role !== 'shop-admin') return null

  return <section className="workspacePage shopUsersPage">
    <AccessSettingsPanel user={user} data={data} section="access" pageHeading={{
      title: 'Agents', description: 'Gérez les agents, les invitations et les accès de vos shops.',
    }} />
  </section>
}
