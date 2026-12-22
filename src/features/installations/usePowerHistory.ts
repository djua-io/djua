import { useEffect, useState } from 'react'
import { demoBoxId } from '../../domain/demo-telemetry'
import type { PowerPoint } from '../../domain/power-history'

const url = 'https://raw.githubusercontent.com/djua-io/djua/demo-power-history/' + demoBoxId + '.json'

export function usePowerHistory() {
  const [archive, setArchive] = useState<PowerPoint[]>([])
  useEffect(() => {
    const abort = new AbortController()
    async function refresh() {
      try {
        const response = await fetch(url, { signal: abort.signal, credentials: 'omit' })
        if (!response.ok) return
        const rows = await response.json()
        if (Array.isArray(rows) && !abort.signal.aborted) {
          setArchive(rows.filter(row => Number.isFinite(row?.time) &&
            [row.solar, row.load, row.energy].every(v => v === null || Number.isFinite(v)) &&
            Number.isInteger(row.samples) && row.samples >= 0))
        }
      } catch { /* Keep the last available archive when the network is unavailable. */ }
    }
    void refresh()
    const timer = setInterval(refresh, 300000)
    return () => { abort.abort(); clearInterval(timer) }
  }, [])
  return archive
}
