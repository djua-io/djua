import { Plus, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { activatableRow, Badge, Button, Card, DataTable, Page } from '../../shared/ui'
import { canReadDemoQuote } from '../quotes'

const projects = [
  { id: 'jean', reference: 'DIM-2026-00124', project: 'Maison de Jean Kabeya', client: 'Jean Kabeya', consumption: '3.84 kWh / jour', status: 'Calculé', quote: 'OE-2026-00847' },
  { id: 'kivu', reference: '', project: 'Kivu Market — Gombe', client: 'Kivu Market SARL', consumption: '—', status: 'Brouillon', quote: 'OE-2026-00851' },
]

export function SizingListPage() {
  const navigate = useNavigate()
  return <Page title="Dimensionnements" sub="Gérez les besoins énergétiques et les systèmes recommandés.">
    <div className="toolbar"><div className="search"><Search size={16} />Rechercher un client ou un projet…</div><Button onClick={() => navigate('/dimensionnements/nouveau')}><Plus size={17} />Nouveau devis</Button></div>
    <Card><DataTable aria-label="Dimensionnements">
      <thead><tr><th>Projet</th><th>Client</th><th>Consommation</th><th>Statut</th><th>Actions</th></tr></thead>
      <tbody>{projects.filter(project => canReadDemoQuote(project.quote)).map(project => {
        const open = () => navigate(`/dimensionnements/${project.id}/appareils`)
        return <tr key={project.id} aria-label={`Ouvrir ${project.project}`} {...activatableRow(open)}>
          <td><b>{project.project}</b>{project.reference && <small>{project.reference}</small>}</td>
          <td>{project.client}</td><td>{project.consumption}</td><td><Badge text={project.status} /></td>
          <td><Button secondary onClick={open} aria-label={`Ouvrir ${project.project}`}>Ouvrir</Button></td>
        </tr>
      })}</tbody>
    </DataTable></Card>
  </Page>
}
