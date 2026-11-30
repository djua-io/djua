import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { demoTechnicianIdentity } from '../../domain/workspace-access'
import { isDemoWorkspace } from '../access/workspace'
import { readFieldTeam, technicianName } from './field-team'

export function commissioningTeamName(ids: string[]) {
  return ids.length ? ids.map(technicianName).join(', ') : 'Non affecté'
}

export function CommissioningTeamSummary({ ids }: { ids: string[] }) {
  return ids.length ? <ul className="commissionTeamSummary">{ids.map(id => <li key={id}>{technicianName(id)}</li>)}</ul> : <>À affecter</>
}

export function CommissioningTeamFields({ shopId, selected, onChange, disabled = false }: {
  shopId?: string; selected: string[]; onChange: (ids: string[]) => void; disabled?: boolean
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const team = readFieldTeam(shopId).filter(person => person.skills.includes('installation'))
  const ids = isDemoWorkspace() ? selected.map(demoTechnicianIdentity) : selected
  const options = [...team, ...ids.filter(id => !team.some(person => person.id === id))
    .map(id => ({ id, name: technicianName(id), available: false }))]
  const expanded = open && !disabled && options.length > 0

  useEffect(() => {
    if (!expanded) return
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [expanded])

  return <div className="commissionTeamPicker" ref={root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }} onKeyDown={event => {
    if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    }
  }}>
    <span id={id + '-label'} className="commissionTeamLabel">Installateurs</span>
    <button type="button" ref={trigger} className="commissionTeamTrigger" aria-expanded={expanded}
      aria-labelledby={`${id}-label ${id}-value`} aria-controls={expanded ? `${id}-options` : undefined}
      disabled={disabled || !options.length} onClick={() => setOpen(value => !value)} onKeyDown={event => {
        if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true) }
      }}>
      <span id={id + '-value'}>{ids.length === 1 ? technicianName(ids[0]) : ids.length > 1 ? `${ids.length} installateurs sélectionnés`
        : options.length ? 'À affecter' : 'Aucun installateur disponible'}</span>
      <ChevronDown size={16} aria-hidden="true" />
    </button>
    {expanded && <div id={id + '-options'} className="commissionTeamMenu" role="group" aria-labelledby={id + '-label'}>
      {options.map(person => {
        const checked = ids.includes(person.id)
        return <label key={person.id} className="commissionTeamOption">
          <input type="checkbox" checked={checked} onChange={() => {
            const next = checked ? ids.filter(id => id !== person.id) : [...ids, person.id]
            if (!next.length && !team.length) setOpen(false)
            onChange(next)
          }} />
          <span>{person.name}{!person.available && <small>Disponibilité à confirmer</small>}</span>
        </label>
      })}
    </div>}
  </div>
}
