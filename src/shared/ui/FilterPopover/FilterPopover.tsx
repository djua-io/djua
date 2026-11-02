import { useEffect, useId, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { createPortal } from 'react-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { Button } from '../Button/Button'
import './filter-popover.css'

type FilterPopoverProps<T> = {
  title: string
  value: T
  defaults: T
  onApply: (value: T) => void
  activeCount: number
  children: (draft: T, setDraft: Dispatch<SetStateAction<T>>) => ReactNode
  description?: string
  note?: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

/** Anchored, viewport-safe filter dialog. Edits remain local until Apply. */
export function FilterPopover<T>({ title, value, defaults, onApply, activeCount, children, description = 'Affinez les résultats du tableau.', note, open: controlledOpen, onOpenChange }: FilterPopoverProps<T>) {
  const id = useId()
  const [localOpen, setLocalOpen] = useState(false)
  const open = controlledOpen ?? localOpen
  const [draft, setDraft] = useState(value)
  const [position, setPosition] = useState({ top: 0, left: 0, maxHeight: 600 })
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLFormElement>(null)
  const latestValue = useRef(value)
  latestValue.current = value
  const changeOpen = (next: boolean, restoreFocus = false) => {
    if (next) setDraft(latestValue.current)
    setLocalOpen(next)
    onOpenChange?.(next)
    if (!next && restoreFocus) trigger.current?.focus()
  }
  const close = useRef(changeOpen)
  close.current = changeOpen

  useLayoutEffect(() => {
    if (!open) return
    setDraft(latestValue.current)
    const place = () => {
      if (!trigger.current || !panel.current) return
      const anchor = trigger.current.getBoundingClientRect()
      const width = panel.current.offsetWidth
      const gap = 12
      const maxHeight = window.innerHeight - 2 * gap
      const height = Math.min(panel.current.scrollHeight + 2, maxHeight)
      const below = window.innerHeight - anchor.bottom - gap - 8
      const above = anchor.top - gap - 8
      const top = height <= below ? anchor.bottom + 8 : height <= above ? anchor.top - height - 8 : window.innerHeight - height - gap
      setPosition({ left: Math.max(gap, Math.min(anchor.right - width, window.innerWidth - width - gap)), top: Math.max(gap, top), maxHeight })
    }
    place()
    const observer = new ResizeObserver(place)
    if (panel.current) observer.observe(panel.current)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => { observer.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true) }
  }, [open])

  useEffect(() => {
    if (!open) return
    const firstField = panel.current?.querySelector<HTMLElement>('select:not(:disabled), input:not(:disabled)')
    const firstControl = firstField ?? panel.current?.querySelector<HTMLElement>('button')
    firstControl?.focus()
    const outside = (event: MouseEvent) => {
      if (!panel.current?.contains(event.target as Node) && !trigger.current?.contains(event.target as Node)) close.current(false)
    }
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close.current(false, true) }
      if (event.key === 'Tab' && panel.current) {
        const controls = Array.from(panel.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')).filter(element => element.getClientRects().length)
        const first = controls[0], last = controls[controls.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
      }
    }
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', keyboard)
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', keyboard) }
  }, [open])

  return <div className="filterPopoverControl">
    <Button secondary className={'filterPopoverTrigger' + (activeCount ? ' filterPopoverTrigger--active' : '')} ref={trigger} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => changeOpen(!open)}>
      <SlidersHorizontal size={16} />Filtres{activeCount > 0 && <span className="filterPopoverCount">{activeCount}</span>}
    </Button>
    {open && createPortal(<form ref={panel} id={id} className="filterPopoverPanel" role="dialog" aria-labelledby={id + '-title'} aria-describedby={id + '-description'} style={position} onSubmit={event => { event.preventDefault(); onApply(draft); changeOpen(false, true) }}>
      <div className="filterPopoverHeading"><div><h2 id={id + '-title'}>{title}</h2><p id={id + '-description'}>{description}</p></div><button type="button" aria-label="Fermer les filtres" onClick={() => changeOpen(false, true)}><X size={18} /></button></div>
      <div className="filterPopoverFields">{children(draft, setDraft)}</div>
      {note && <div className="filterPopoverNote">{note}</div>}
      <div className="filterPopoverActions"><button className="filterPopoverReset" type="button" onClick={() => setDraft(defaults)}>Réinitialiser</button><Button secondary type="button" onClick={() => changeOpen(false, true)}>Annuler</Button><Button type="submit">Appliquer</Button></div>
    </form>, document.body)}
  </div>
}
