import { Box, CircleAlert, TriangleAlert, Wifi } from 'lucide-react'
import type { InstallationSummary } from '../../domain/installations'
import { KpiCard, KpiGrid } from '../../shared/ui'

export function InstallationKpis({ statuses }: { statuses: readonly (InstallationSummary['status'] | undefined)[] }) {
  const count = (status: InstallationSummary['status']) => statuses.filter(value => value === status).length
  const share = (value: number) => (statuses.length ? value / statuses.length * 100 : 0).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' % du parc'
  const normal = count('normal'), watch = count('watch'), critical = count('critical')

  return <KpiGrid label="Indicateurs du parc solaire">
    <KpiCard icon={Box} tone="neutral" label="Installations" value={statuses.length.toLocaleString('fr-FR')} description="Installations de votre périmètre" />
    <KpiCard icon={Wifi} tone="green" label="En bon état (en ligne)" value={normal} description={share(normal)} />
    <KpiCard icon={TriangleAlert} tone="amber" label="À surveiller" value={watch} description={share(watch)} />
    <KpiCard icon={CircleAlert} tone="red" label="Critique" value={critical} description={share(critical)} />
  </KpiGrid>
}
