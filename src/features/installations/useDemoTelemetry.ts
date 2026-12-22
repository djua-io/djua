import { subscribeDemoTelemetry } from './demo-mqtt'
import { useEffect, useState } from 'react'
import { demoBoxId, demoTelemetry } from '../../domain/demo-telemetry'

export function useDemoTelemetry(enabled: boolean) {
  const [reading, setReading] = useState(() => demoTelemetry(null, Date.now()))
  useEffect(() => {
    if (!enabled) return
    if (!['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return subscribeDemoTelemetry(setReading)
    let controller: AbortController | undefined
    async function refresh() {
      controller = new AbortController()
      const request = controller
      const timeout = setTimeout(() => request.abort(), 5000)
      try {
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
  return reading
}
