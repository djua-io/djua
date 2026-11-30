import { useLocation, useNavigate } from 'react-router-dom'

const installationTabs = [
  { path: '', label: 'Vue d’ensemble' },
  { path: '/integrite', label: 'Intégrité du kit' },
  { path: '/localisation', label: 'Localisation' },
  { path: '/interventions', label: 'Interventions' },
] as const

export function InstallationTabs({ id, active, className = '' }: { id: string; active: typeof installationTabs[number]['path']; className?: string }) {
  const navigate = useNavigate()
  const { search } = useLocation()

  return <nav className={`installationTabs ${className}`} aria-label="Navigation de l’installation">
    {installationTabs.map(({ path, label }) => <button key={path} type="button"
      className={path === active ? 'active' : undefined} aria-current={path === active ? 'page' : undefined}
      onClick={() => navigate({ pathname: `/installations/${encodeURIComponent(id)}${path}`, search })}>{label}</button>)}
  </nav>
}
