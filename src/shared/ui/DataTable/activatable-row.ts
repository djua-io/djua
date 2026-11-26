import type { KeyboardEvent, MouseEvent } from 'react'
import './data-row.css'

const control = 'a, button, input, select, textarea, label, summary, [contenteditable], [role="button"], [role="link"], [data-row-control]'

export function activatableRow(activate: () => void) {
  return {
    tabIndex: 0,
    'data-activatable-row': true,
    onClick(event: MouseEvent<HTMLElement>) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      const target = event.target
      if (!(target instanceof Element) || !event.currentTarget.contains(target)) return
      const innerControl = target.closest(control)
      if (innerControl && innerControl !== event.currentTarget && event.currentTarget.contains(innerControl)) return
      activate()
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if (event.defaultPrevented || event.target !== event.currentTarget || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return
      event.preventDefault()
      activate()
    },
  }
}
