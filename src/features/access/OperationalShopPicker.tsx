import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import type { OperationalShop } from '../../domain/operational-filters'
import { Input } from '../../shared/ui'
import './operational-filters.css'

type Props = {
  shops: OperationalShop[]
  selected: readonly OperationalShop[]
  multiple?: boolean
  query: string
  onQueryChange: (query: string) => void
  onSelect: (shopId: string) => void
}

export function OperationalShopPicker({ shops, selected, multiple = false, query, onQueryChange, onSelect }: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const options = query.trim() ? shops : [{ id: '', name: 'Tous les shops' }, ...shops]
  const selectionLabel = selected.length > 1 ? `${selected.length} shops sélectionnés` : selected[0]?.name || ''
  const active = open && activeIndex >= 0 && activeIndex < options.length

  useEffect(() => {
    if (active) list.current?.children.item(activeIndex)?.scrollIntoView({ block: 'nearest' })
  }, [active, activeIndex])

  function close() {
    setOpen(false)
    setActiveIndex(-1)
    if (multiple) onQueryChange('')
  }

  function choose(shopId: string) {
    onSelect(shopId)
    if (!multiple || !shopId) close()
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (options.length) {
        const direction = event.key === 'ArrowDown' ? 1 : -1
        setActiveIndex(active ? (activeIndex + direction + options.length) % options.length : direction === 1 ? 0 : options.length - 1)
      }
    }
    if (event.key === 'Enter' && active) {
      event.preventDefault()
      choose(options[activeIndex].id)
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      close()
    }
  }

  return <div className="operationalShopPicker">
    <label htmlFor={id}>Shop</label>
    <div className="operationalShopControl">
      <Input id={id} ref={input} role="combobox" aria-expanded={open} aria-autocomplete="list" aria-controls={open ? `${id}-options` : undefined} aria-activedescendant={active ? `${id}-option-${activeIndex}` : undefined}
        autoComplete="off" placeholder={open ? 'Rechercher un shop…' : 'Tous les shops'} value={open && multiple ? query : query || selectionLabel} onClick={event => {
          if (!open && selected.length) event.currentTarget.select()
          setOpen(true)
        }} onBlur={close} onKeyDown={onKeyDown}
        onFocus={event => event.currentTarget.select()}
        onChange={event => { onQueryChange(event.target.value); setActiveIndex(-1); setOpen(true) }} />
      <button type="button" tabIndex={-1} aria-label={open ? 'Masquer les shops' : 'Afficher les shops'} onMouseDown={event => event.preventDefault()} onClick={() => {
        if (open) close()
        else { input.current?.focus(); setOpen(true) }
      }}><ChevronDown size={16} aria-hidden="true" /></button>
    </div>
    {open && <div className="operationalShopMenu">
      <div id={`${id}-options`} ref={list} role="listbox" aria-label="Shops disponibles" aria-multiselectable={multiple || undefined}>
        {options.map((option, index) => {
          const isSelected = option.id ? selected.some(shop => shop.id === option.id) : !selected.length
          return <div key={option.id} id={`${id}-option-${index}`} role="option" aria-selected={isSelected} className={index === activeIndex ? 'is-active' : undefined} onMouseDown={event => event.preventDefault()} onClick={() => choose(option.id)}>
            {option.name}{isSelected && <Check size={15} aria-hidden="true" />}
          </div>
        })}
      </div>
      {!shops.length && <p role="status">Aucun shop trouvé.</p>}
    </div>}
  </div>
}
