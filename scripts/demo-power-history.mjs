import { DatabaseSync } from 'node:sqlite'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { connect } from 'mqtt'

const device = 'DJUA-KIN-000001'
const branch = 'demo-power-history'
const remote = 'https://github.com/djua-io/djua.git'
const root = join(process.env.LOCALAPPDATA, 'DjuaPowerHistory')
const repo = join(root, 'public')
mkdirSync(repo, { recursive: true })
const db = new DatabaseSync(join(root, 'power.sqlite'))
db.exec('CREATE TABLE IF NOT EXISTS power(time INTEGER PRIMARY KEY, solar REAL, load REAL, energy REAL)')
const insert = db.prepare('INSERT OR IGNORE INTO power VALUES(?,?,?,?)')
const number = value => Number.isFinite(value) ? value : null
function record(data, time) {
  if (data?.kit_id !== device || data.schema_version !== 3 || !Number.isFinite(data.uptime_ms)) return
  const solar = data.solar?.valid === true ? data.solar : null
  insert.run(time, number(solar?.power_w), number(data.consumption?.total_power_w),
    solar?.energy_complete === true ? number(solar.energy_interval_wh) : null)
}

// Import existing local samples up to the first independent collection.
const source = join(homedir(), 'Documents', 'ChatGPT', 'Djua Firmware', 'iot_box_v2', 'api', '.data', 'dashboard.sqlite3')
if (!db.prepare('SELECT 1 FROM power LIMIT 1').get() && existsSync(source)) {
  const archive = new DatabaseSync(source, { readOnly: true })
  db.exec('BEGIN')
  for (const row of archive.prepare("SELECT received_time,record FROM dashboard_messages WHERE kit_id=? AND kind='telemetry'").iterate(device)) {
    record(JSON.parse(row.record).data, Math.round(row.received_time * 1000))
  }
  db.exec('COMMIT')
  archive.close()
}

const run = promisify(execFile)
const git = (...args) => run('git', args, { cwd: repo, windowsHide: true, timeout: 90000,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } })
let busy = false
async function publish() {
  if (busy) return
  busy = true
  try {
    const cutoff = Math.floor(Date.now() / 300000) * 300000
    db.prepare('DELETE FROM power WHERE time < ?').run(cutoff - 91 * 86400000)
    // Only complete time buckets and numeric power aggregates leave the PC.
    const rows = db.prepare(`
      SELECT (time / 300000) * 300000 AS time, avg(solar) AS solar,
        avg(load) AS load, count(load) AS samples, sum(energy) AS energy
      FROM power WHERE time < ? GROUP BY 1 ORDER BY 1
    `).all(cutoff)
    if (!rows.length) return
    if (!existsSync(join(repo, '.git'))) await git('init', '-b', branch)
    const file = device + '.json'
    writeFileSync(join(repo, file), JSON.stringify(rows, null, 1) + '\n')
    await git('add', '--', file)
    if ((await git('diff', '--cached', '--name-only')).stdout.trim()) {
      await git('-c', 'user.name=Djua Demo', '-c', 'user.email=demo@users.noreply.github.com',
        'commit', '-m', 'Update demo power aggregates', '--', file)
    }
    await git('push', remote, 'HEAD:refs/heads/' + branch)
    writeFileSync(join(root, 'published.txt'), new Date().toISOString() + ' buckets=' + rows.length)
  } finally { busy = false }
}

if (process.argv.includes('--publish')) {
  await publish()
} else {
  const client = connect('mqtts://test.mosquitto.org:8886', { reconnectPeriod: 10000, clean: true })
  const log = error => writeFileSync(join(root, 'last-error.txt'), new Date().toISOString() + ' ' + error.message)
  client.on('error', log)
  client.on('connect', () => client.subscribe('djua/test/' + device + '/telemetry', error => { if (error) log(error) }))
  client.on('message', (_, payload, packet) => {
    if (packet.retain || payload.length > 32768) return
    try { record(JSON.parse(payload.toString()), Date.now()) } catch (error) { log(error) }
  })
  void publish().catch(log)
  setInterval(() => void publish().catch(log), 15 * 60000)
}
