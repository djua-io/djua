import { demoBoxId, demoTelemetry, readFence } from '../../domain/demo-telemetry'

const fenceTopic = 'djua/test/' + demoBoxId + '/geofence'
const topic = 'djua/test/' + demoBoxId + '/telemetry'

// The ESP32 publishes its own clock, which can drift. Like the local API,
// timestamp only newly delivered messages, never a retained broker snapshot.
export function decodeTelemetry(message: string, receivedAt: number) {
  try {
    const data = JSON.parse(message)
    if (data?.kit_id !== demoBoxId || data.schema_version !== 3 ||
        !Number.isFinite(data.uptime_ms) || !Number.isFinite(data.interval_seconds) ||
        data.interval_seconds <= 0 || data.interval_seconds > 60) return
    return { device_id: demoBoxId, received_at: new Date(receivedAt).toISOString(), data }
  } catch {
    return
  }
}

// Keep receipt time across navigation between the fleet and the detail page.
let fence: ReturnType<typeof readFence>
let latest: ReturnType<typeof decodeTelemetry>

export function subscribeDemoTelemetry(update: (reading: ReturnType<typeof demoTelemetry>) => void, updateFence: (value: typeof fence) => void) {
  let disposed = false

  let disconnect: (() => void) | undefined
  const refresh = () => update(demoTelemetry(latest, Date.now()))
  refresh()
  updateFence(fence)
  const timer = setInterval(refresh, 5000)

  void import('mqtt').then(({ connect }) => {
    if (disposed) return
    // Published read-only test account at https://test.mosquitto.org/
    const client = connect('wss://test.mosquitto.org:8091/mqtt', {
      username: 'ro', password: 'readonly', reconnectPeriod: 5000,
      forceNativeWebSocket: true, connectTimeout: 90000, resubscribe: false,
    })
    disconnect = () => client.end(true)
    client.on('connect', () => {
      client.subscribe([topic, fenceTopic], error => { if (error && !disposed) client.reconnect() })
    })
    client.on('message', (name, bytes, packet) => {
      if (disposed || packet.retain || bytes.length > 32768) return
      if (name === fenceTopic) {
        try {
          fence = readFence(JSON.parse(bytes.toString()), Date.now())
          updateFence(fence)
        } catch { /* Ignore malformed messages. */ }
        return
      }
      if (name !== topic) return
      const next = decodeTelemetry(bytes.toString(), Date.now())
      if (!next) return
      latest = next
      refresh()
    })
    client.on('error', () => { if (!disposed) refresh() })
  }).catch(() => { if (!disposed) refresh() })

  return () => {
    disposed = true
    clearInterval(timer)
    disconnect?.()
  }
}
