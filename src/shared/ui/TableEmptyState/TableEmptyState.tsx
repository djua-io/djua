import { SearchX, type LucideIcon } from 'lucide-react'
import { Button } from '../Button/Button'
import './table-empty-state.css'

export function TableEmptyState({ title, description, icon: Icon = SearchX, onReset, resetLabel = 'Effacer les filtres' }: { title: string; description: string; icon?: LucideIcon; onReset?: () => void; resetLabel?: string }) {
  return <div className="tableEmptyState" role="status">
    <Icon size={28} aria-hidden="true" />
    <b>{title}</b><p>{description}</p>
    {onReset && <Button secondary onClick={onReset}>{resetLabel}</Button>}
  </div>
}
