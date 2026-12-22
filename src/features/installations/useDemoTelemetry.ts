import { subscribeDemoTelemetry } from './demo-mqtt'
import { useEffect, useState } from 'react'
import { demoBoxId, demoTelemetry, readFence } from '../../domain/demo-telemetry'

type Reading = ReturnType<typeof demoTelemetry>
type Point = NonNullable<Reading['point']>
const history: Point[] = []
let recent: Reading | undefined

export function useDemoTelemetry(enabled: boolean) {
  const [reading, publish] = useState(() =>
    enabled && recent?.point && Date.now() - recent.point.time < 15000 ? recent : demoTelemetry(null, Date.now()))
  const [fence, setFence] = useState<ReturnType<typeof readFence>>()
  const [waiting, setWaiting] = useState(true)
  useEffect(() => {
    if (!enabled || reading.known) return
    const timer = setTimeout(() => setWaiting(false), 30000)
    return () => clearTimeout(timer)
  }, [enabled, reading.known])
  useEffect(() => {
    if (!enabled) return
    function setReading(next: Reading) {
      const point = next.point
      if (point && (!history.length || point.time > history[history.length - 1].time)) {
        history.push(point)
        if (history.length > 8640) history.shift()
      }
      recent = next
      publish(next)
    }
    if (!['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return subscribeDemoTelemetry(setReading, setFence)
    let controller: AbortController | undefined
    async function refresh() {
      controller = new AbortController()
      const request = controller
      const timeout = setTimeout(() => request.abort(), 5000)
      try {
        void fetch('http://127.0.0.1:8000/devices/' + demoBoxId + '/geofence/latest', {
          cache: 'no-store', credentials: 'omit', signal: request.signal,
        }).then(r => r.json()).then(r => {
          if (controller === request) setFence(readFence(r.data, Date.parse(r.received_at)))
        }).catch(() => {})
        const response = await fetch('http://127.0.0.1:8000/devices/' + demoBoxId + '/telemetry/latest', {
          cache: 'no-store', credentials: 'omit', signal: request.signal,
        })
        const payload = response.ok ? await response.json() : null
        if (controller === request) setReading(demoTelemetry(payload, Date.now()))
      } catch {
        if (controller === request) setReading(demoTelemetry(null, Date.now()))
      } finally {
        clearTimeout(timeout)
      }
    }
    void refresh()
    const timer = setInterval(refresh, 10000)
    return () => {
      clearInterval(timer)
      controller?.abort()
      controller = undefined
    }
  }, [enabled])
  const connecting = enabled && waiting && !reading.known
  return { ...reading, connecting,
    fence: fence && reading.online && Math.abs(Date.now() - fence.time) < 30000 ? fence : undefined,
    history: enabled ? history.slice() : [],
    summary: connecting ? { ...reading.summary, last: 'Connexion…', global: 'Connexion…', status: 'watch' as const } : reading.summary }
}

export function demoHeader(feed: ReturnType<typeof useDemoTelemetry>) {
  const { id, client, site, location } = feed.summary
  return { id, client, site, location, lastData: feed.last,
    connectionLabel: feed.connecting ? 'Connexion…' : feed.online ? 'Active' : 'Hors ligne',
    connection: feed.online ? 'online' as const : 'offline' as const }
}
