import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { reportModuleLabels, type OperationalReportModule, type ReportRow } from '../../domain/reports'
import { activatableRow, DataTable, DetailCard, TableEmptyState } from '../../shared/ui'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' })
const tableLabels: Record<OperationalReportModule, { title: string; detail: string }> = {
  quotes: { title: 'Devis du shop', detail: 'Type de projet' },
  commissioning: { title: 'Dossiers de mise en service du shop', detail: 'Rendez-vous et kit' },
  installations: { title: 'Installations du shop', detail: 'Dernière donnée' },
  interventions: { title: 'Interventions du shop', detail: 'Anomalie' },
}

function recordPath(module: OperationalReportModule, id: string) {
  const reference = encodeURIComponent(id)
  switch (module) {
    case 'quotes': return `/devis/${reference}`
    case 'commissioning': return `/mise-en-service?dossier=${reference}`
    case 'installations': return `/installations/${reference}`
    case 'interventions': return `/interventions?ticket=${reference}`
  }
}

export function ShopActivityTable({ module, rows }: { module: OperationalReportModule; rows: ReportRow[] }) {
  const navigate = useNavigate()
  const { title, detail } = tableLabels[module]
  const showDate = module !== 'installations'

  return <DetailCard title={title}>
    {rows.length ? <div className="accessTableScroll"><DataTable className="accessTable shopActivityTable" aria-label={title}>
      <thead><tr>
        <th scope="col">Référence / Client</th><th scope="col">Statut</th><th scope="col">{detail}</th>
        {showDate && <th scope="col">{module === 'interventions' ? 'Détection' : 'Création'}</th>}
      </tr></thead>
      <tbody>{rows.map(row => {
        const to = recordPath(module, row.id)
        const date = Date.parse(row.date)
        return <tr key={row.id} aria-label={`Ouvrir ${row.id} · ${row.client}`} {...activatableRow(() => navigate(to))}>
          <td><Link className="shopActivityLink" to={to}><b>{row.id}</b><ArrowRight size={14} aria-hidden="true" /></Link><small>{row.client}</small></td>
          <td><span className="accessTag">{row.status}</span></td>
          <td>{row.detail || '—'}</td>
          {showDate && <td>{Number.isFinite(date) ? dateFormat.format(date) : '—'}</td>}
        </tr>
      })}</tbody>
    </DataTable></div> : <TableEmptyState title="Aucun dossier pour ce shop" description={`Les dossiers rattachés à ce shop apparaîtront dans l’onglet ${reportModuleLabels[module]}.`} />}
  </DetailCard>
}
