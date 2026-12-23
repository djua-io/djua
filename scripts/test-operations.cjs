const assert = require('node:assert/strict')
const path = require('node:path')
const { registerHooks } = require('node:module')

// Node 24 runs the actual TypeScript rules without a test-runner dependency.
registerHooks({ resolve(specifier, context, nextResolve) {
  return nextResolve(specifier.startsWith('.') && !path.extname(specifier) ? specifier + '.ts' : specifier, context)
} })
function loadTypescript(filename) {
  return require(path.resolve(filename))
}
const commissioning = loadTypescript('src/domain/commissioning.ts')
const operational = loadTypescript('src/domain/operational-filters.ts')
const interventions = loadTypescript('src/domain/interventions.ts')
const navigation = loadTypescript('src/app/navigation.ts')
const dashboard = loadTypescript('src/domain/dashboard.ts')
let checks = 0
function test(name, run) { run(); checks++; console.log('PASS', name) }
test('Demo telemetry uses receipt time, expires after three intervals and recovers', () => {
  const { demoBoxId, demoTelemetry } = loadTypescript('src/domain/demo-telemetry.ts')
  const now = Date.now()
  const sample = { device_id: demoBoxId, received_at: new Date(now).toISOString(), data: {
    kit_id: demoBoxId, interval_seconds: 10, solar: { valid: true, power_w: 0 },
    consumption: { total_power_w: 9.84, complete: false }, battery: { valid: false, voltage_v: 12 },
  } }
  const fresh = demoTelemetry(sample, now + 29999)
  assert.equal(fresh.online, true)
  assert.deepEqual(fresh.point, { time: now, solar: 0, load: 9.84, energy: null })
  const tiny = demoTelemetry({ ...sample, data: { ...sample.data, solar: {
    valid: true, power_w: 0.000037484, energy_complete: true, energy_interval_wh: 1e-7,
  } } }, now)
  assert.equal(tiny.summary.production, '37,5 µW')
  assert.equal(tiny.point.energy, 1e-7)
  assert.equal(fresh.summary.production, '0 W')
  assert.equal(fresh.summary.consumption, '9,84 W (partielle)')
  assert.equal(fresh.battery, '—')
  for (const payload of [null, {}, sample, { ...sample, received_at: 'invalid' }]) {
    const stale = demoTelemetry(payload, now + 30000)
    assert.equal(stale.online, false)
    assert.equal(stale.point, undefined)
    assert.equal(stale.summary.production, '—')
    assert.match(stale.summary.last, /Hors ligne/)
  }
  assert.equal(demoTelemetry({ ...sample, device_id: 'other' }, now).online, false)
  assert.equal(demoTelemetry({ ...sample, received_at: new Date(now + 40000).toISOString() }, now + 40000).online, true)
})
test('Public box feed normalizes fresh V3 messages and ignores unrelated or malformed data', () => {
  const { decodeTelemetry } = loadTypescript('src/features/installations/demo-mqtt.ts')
  const { demoBoxId, demoTelemetry } = loadTypescript('src/domain/demo-telemetry.ts')
  const now = Date.now()
  const data = { kit_id: demoBoxId, schema_version: 3, uptime_ms: 10000, interval_seconds: 10,
    timestamp: '2000-01-01T00:00:00Z', solar: { valid: true, power_w: 16 } }
  const sample = decodeTelemetry(JSON.stringify(data), now)
  assert.equal(demoTelemetry(sample, now).summary.production, '16 W')
  assert.equal(demoTelemetry(sample, now + 30000).online, false)
  assert.equal(decodeTelemetry('bad json', now), undefined)
  for (const patch of [{ kit_id: 'other' }, { interval_seconds: 9999 }, { uptime_ms: null }, { schema_version: 0 }]) {
    assert.equal(decodeTelemetry(JSON.stringify({ ...data, ...patch }), now), undefined)
  }
})
test('Power history respects Kinshasa midnight, sample weights and archived bucket precedence', () => {
  const { powerPeriod, bucketMs } = loadTypescript('src/domain/power-history.ts')
  const midnight = Date.parse('2026-12-21T23:00:00Z')
  const now = midnight + bucketMs * 2
  const sample = { time: midnight, solar: 12, energy: 1, load: 6, samples: 3 }
  const archive = [{ ...sample, time: midnight - bucketMs }, sample]
  const live = [{ ...sample, time: midnight + 1000 }, { time: now, solar: null, energy: null, load: 2 }]
  const today = powerPeriod(archive, live, now, 1, 0)
  assert.equal(today.chart.length, 2)
  assert.equal(today.energy, 1)
  assert.equal(today.load, 5)
  assert.equal(today.older, true)
  assert.equal(powerPeriod(archive, live, now, 1, 1).energy, 1)
  for (const days of [7, 30, 90]) assert.equal(powerPeriod(archive, live, now, days, 0).energy, 2)
  assert.equal(powerPeriod([], [], now, 30, 0).energy, null)
})
test('Demo geofence accepts only the device zone and respects missing GPS fixes', () => {
  const { readFence, demoBoxId } = loadTypescript('src/domain/demo-telemetry.ts')
  const data = { kit_id: demoBoxId, state: 'OUTSIDE', position_usable: true, distance_m: 24,
    zone: { center_latitude: -4, center_longitude: 15, enter_radius_m: 10, exit_radius_m: 20 } }
  assert.equal(readFence(data, 100).state, 'OUTSIDE')
  assert.equal(readFence({ ...data, position_usable: false }, 100).state, 'UNKNOWN')
  assert.equal(readFence({ ...data, kit_id: 'other' }, 100), undefined)
})
test('Component status takes precedence over sensor validity and zero watts can be valid', () => {
  const { demoTelemetry, demoBoxId } = loadTypescript('src/domain/demo-telemetry.ts')
  const now = Date.now()
  const sample = { device_id: demoBoxId, received_at: new Date(now).toISOString(), data: {
    kit_id: demoBoxId, interval_seconds: 10,
    solar: { valid: true, status: 'unavailable', power_w: 0 },
    battery: { valid: true, voltage_v: 24.62 }, inverter: { status: 'available', basis: 'measured' },
    ac_load: { valid: true, active_power_w: 0 }, location: { valid: false },
    consumption: { complete: true, total_power_w: -2.665e-7 },
  } }
  const feed = demoTelemetry(sample, now)
  assert.deepEqual(feed.components, { solar: 'unavailable', battery: 'available', inverter: 'available',
    ac: 'available', gps: 'unavailable', gsm: 'unknown' })
  assert.equal(feed.summary.production, '0 W')
  assert.equal(feed.summary.consumption, '0 W')
  assert.equal(feed.point.load, 0)
  assert.equal(feed.acPower, '0 W')
  assert.equal(demoTelemetry(sample, now + 31000).components.inverter, 'unknown')
  sample.data.solar = { valid: true, status: 'available', power_w: -0.01 }
  sample.data.battery.valid = false
  const changed = demoTelemetry(sample, now)
  assert.equal(changed.components.solar, 'available')
  assert.equal(changed.components.battery, 'unavailable')
  assert.equal(changed.summary.production, '0 W')
})
test('Negative period totals and chart values display as zero without rewriting the archive', () => {
  const { powerPeriod } = loadTypescript('src/domain/power-history.ts')
  const row = { time: Date.now(), solar: -0.00003, load: -0.000000112, energy: -0.000236 }
  const range = powerPeriod([row], [], row.time, 30, 0)
  assert.equal(range.energy, 0)
  assert.equal(range.load, 0)
  assert.equal(range.chart[0].solar, 0)
  assert.equal(range.chart[0].load, 0)
  assert.equal(row.energy, -0.000236)
})
test('Demo GPS survives reload, invalid signals and delayed snapshots until a newer valid fix', () => {
  const { deviceFix, newestFix, validFix, demoBoxId } = loadTypescript('src/domain/demo-telemetry.ts')
  const data = { kit_id: demoBoxId, latitude: -4, longitude: 15, location: { valid: true } }
  const first = deviceFix(data, 100, 200)
  assert.deepEqual(first, { time: 100, coordinates: [-4, 15] })
  const saved = validFix(JSON.parse(JSON.stringify(first)), 200)
  for (const change of [{ location: { valid: false } }, { latitude: 95 }, { longitude: null },
    { kit_id: 'other' }, { position_usable: false }, { latitude: 0, longitude: 0 }]) {
    assert.equal(newestFix(saved, deviceFix({ ...data, ...change }, 150, 200), 200), saved)
  }
  assert.equal(newestFix(saved, { ...first, time: 90 }, 200), saved)
  assert.equal(newestFix(saved, { ...first, time: 90000 }, 200), saved)
  const next = deviceFix({ ...data, position_usable: true, latitude: -5 }, 180, 200)
  assert.deepEqual(newestFix(saved, next, 200), { time: 180, coordinates: [-5, 15] })
})

const ready = { id: 'MES-1', status: 'Planifiée', kit: 'Kit solaire validé', technicianId: 'T1', scheduledDate: '2026-11-05', latitude: '-4.3', longitude: '15.3', hasBox: true, boxId: 'DJB-1', checks: ['equipment', 'tests', 'handover', 'record'], holdReason: '', workflow: { version: 2, site: [], timeSlot: '08:00 – 12:00', readings: null, finalConfirmed: false } }
test('Planning requires a real date, installer and time slot; unplanned dossiers cannot finish', () => {
  assert.ok(commissioning.commissioningTransitionError({ ...ready, status: 'À planifier' }, 'Terminée'))
  for (const patch of [{ technicianId: '' }, { scheduledDate: '' }, { scheduledDate: '2026-02-30' }, { workflow: { ...ready.workflow, timeSlot: '' } }]) {
    assert.ok(commissioning.commissioningTransitionError({ ...ready, status: 'À planifier', ...patch }, 'Planifiée'))
  }
})
test('Only four public commissioning states exist; lateness starts the day after the appointment', () => {
  assert.deepEqual([...commissioning.commissioningStatuses], ['À planifier', 'Planifiée', 'En retard', 'Terminée'])
  assert.equal(commissioning.commissioningStatus(ready, '2026-11-04'), 'Planifiée')
  assert.equal(commissioning.commissioningStatus(ready, '2026-11-05'), 'Planifiée')
  assert.equal(commissioning.commissioningStatus(ready, '2026-11-06'), 'En retard')
  assert.equal(commissioning.commissioningDelayDays(ready, '2026-11-09'), 4)
  assert.equal(commissioning.commissioningStatus({ ...ready, status: 'Terminée' }, '2027-01-01'), 'Terminée')
  assert.equal(commissioning.commissioningStatus({ ...ready, status: 'À planifier' }, '2027-01-01'), 'À planifier')
})
test('Kinshasa calendar boundaries are independent of the browser timezone, including leap dates', () => {
  assert.equal(commissioning.commissioningDate('2026-11-05T22:59:59Z'), '2026-11-05')
  assert.equal(commissioning.commissioningDate('2026-11-05T23:00:00Z'), '2026-11-06')
  assert.equal(commissioning.commissioningDelayDays({ ...ready, scheduledDate: '2028-02-28' }, '2028-03-01'), 2)
  assert.equal(commissioning.commissioningStatus({ ...ready, scheduledDate: '' }, '2026-11-09'), 'Planifiée')
})
test('Operational filters combine territory, shop name and inclusive dates, including as-of park counts', () => {
  const shops = [
    { id: 'k', name: 'Shop Gombe', city: 'Kinshasa', province: 'Kinshasa' },
    { id: 'l', name: 'Shop Énergie', city: 'Lubumbashi', province: 'Haut-Katanga' },
    { id: 's', name: 'Shop Kipushi', city: 'Kipushi', province: 'haut-katanga' },
  ]
  const records = [
    { id: 'old', shopId: 'l', at: '2026-11-07' }, { id: 'new', shopId: 'l', at: '2026-11-09' },
    { id: 'kin', shopId: 'k', at: '2026-11-07' }, { id: 'kip', shopId: 's', at: '2026-11-07' }, { id: 'unknown', shopId: 'l' },
  ]
  const timeZone = 'Africa/Lubumbashi'
  const results = patch => operational.filterOperationalRecords(records, shops, { ...operational.defaultOperationalFilters, ...patch }, row => row.shopId, row => operational.operationalDateKey(row.at, timeZone)).map(row => row.id)
  assert.deepEqual(results({}), ['old', 'new', 'kin', 'kip', 'unknown'])
  assert.deepEqual(results({ province: 'Haut-Katanga', end: '2026-11-07' }), ['old', 'kip'])
  assert.deepEqual(results({ province: 'Haut-Katanga', city: 'Lubumbashi', shopId: 'l', shopName: ' energie ', start: '2026-11-07', end: '2026-11-07' }), ['old'])
  assert.deepEqual(results({ shopId: 'k', shopName: 'energie' }), [])
  assert.equal(operational.operationalLocationOptions(shops, 'province').length, 2)
  assert.equal(operational.operationalDateKey('2026-11-07T22:00:00Z', timeZone), '2026-11-08')
  assert.equal(operational.operationalDateKey('2026-02-30', timeZone), '')
  assert.equal(operational.commissioningCreationDate({ history: [{ at: '2026-11-07' }, { at: '2026-11-10' }] }, timeZone), '2026-11-07')
})
const parkProjection = loadTypescript('src/domain/commissioned-installations.ts')
const dossier = () => commissioning.normalizeCommissioningRecord({ ...ready, status: 'À planifier', installationId: 'INS-1', quoteId: 'Q1', client: 'Client test', phone: '+243 00', address: 'Site test', zone: 'Gombe', technicianId: '', scheduledDate: '', checks: [], note: '', evidence: [], history: [] })
const addressRules = loadTypescript('src/domain/commissioning-address.ts')
const sizingCustomer = loadTypescript('src/domain/sizing-customer.ts')
const financing = loadTypescript('src/domain/financing.ts')
const sizingPayment = loadTypescript('src/features/sizing/payment/payment-repository.ts')
test('Time ranges preserve stored text and sizing totals handle split and overnight usage', () => {
  const { formatTimeSlot, readTimeSlot, normaliseClockTime } = loadTypescript('src/shared/lib/clock-times.ts')
  const { dailyUsageHours } = loadTypescript('src/domain/sizing.ts')
  const ranges = ['22:00 – 02:00', '08:00–12:00'].map(readTimeSlot)
  assert.equal(formatTimeSlot(ranges[0]), '22:00 – 02:00')
  assert.equal(normaliseClockTime('930'), '09:30')
  assert.equal(dailyUsageHours(ranges), 8)
  assert.equal(dailyUsageHours(['00:00 – 03:00', '22:00 – 00:00'].map(readTimeSlot)), 5)
  assert.equal(dailyUsageHours([...ranges, readTimeSlot('01:00 – 03:00')]), undefined)
  assert.equal(dailyUsageHours([readTimeSlot('08:00 – ')]), undefined)
  assert.equal(dailyUsageHours([readTimeSlot('08:00 – 09:00 – 12:00')]), undefined)
})

test('Appliance slots follow the start by two hours until the end is edited', () => {
  const { applianceUsage, initialApplianceUsageSlots, updateApplianceUsageSlot } = loadTypescript('src/domain/sizing.ts')
  const [initial] = initialApplianceUsageSlots()
  assert.deepEqual(initial, { from: '08:00', to: '10:00', automaticEnd: true })
  const afternoon = updateApplianceUsageSlot(initial, 'from', '14:30')
  assert.equal(afternoon.to, '16:30')
  const overnight = updateApplianceUsageSlot(afternoon, 'from', '23:30')
  assert.equal(overnight.to, '01:30')
  assert.deepEqual(applianceUsage([overnight]), { hours: 2, period: 'Nuit' })
  const overridden = updateApplianceUsageSlot(overnight, 'to', '02:00')
  const [saved] = initialApplianceUsageSlots({ slots: [overridden] })
  assert.equal(updateApplianceUsageSlot(saved, 'from', '22:00').to, '02:00')
  assert.equal(updateApplianceUsageSlot({ from: '08:00', to: '13:00' }, 'from', '09:00').to, '13:00')
  assert.equal(applianceUsage(initialApplianceUsageSlots({ hours: 1.3, period: 'Jour' })).hours, 1.3)
  assert.deepEqual(applianceUsage([{ from: '00:00', to: '24:00' }]), { hours: 24, period: 'Les deux' })
})
test('Payment selection uses the system duration and preserves quote data for both modes', () => {
  const original = { payment: 'plan', plan: 12, status: 'Brouillon', activities: ['Devis créé'], other: 'kept' }
  const selected = financing.systemPaymentSelection(original, 'plan')
  assert.equal(selected.plan, financing.defaultPaymentDurationMonths)
  assert.ok(financing.plans.some(plan => plan.months === selected.plan))
  assert.equal(financing.systemPaymentSelection(selected, 'cash').payment, 'cash')
  assert.equal(financing.systemPaymentSelection(selected, 'cash').plan, financing.defaultPaymentDurationMonths)
  assert.deepEqual(selected.activities, original.activities)
  assert.equal(selected.other, original.other)
  assert.equal(original.plan, 12)
})
test('Saving payment before quote navigation replaces old durations without losing quote status or history', () => {
  const previous = global.localStorage
  let saved = JSON.stringify({ payment: 'plan', plan: 36, status: 'Brouillon', activities: ['Activité existante'], reference: 'Q1' })
  global.localStorage = { getItem: () => saved, setItem: (_, value) => { saved = value } }
  try {
    for (const mode of ['cash', 'plan']) {
      sizingPayment.saveSizingPaymentMode(mode)
      const result = JSON.parse(saved)
      assert.equal(sizingPayment.readSizingPaymentMode(), mode)
      assert.equal(result.plan, financing.defaultPaymentDurationMonths)
      assert.equal(result.status, 'Brouillon')
      assert.deepEqual(result.activities, ['Activité existante'])
      assert.equal(result.reference, 'Q1')
    }
  } finally { global.localStorage = previous }
})
const sizingWeather = loadTypescript('src/features/sizing/customer-details/sizing-weather-api.ts')
test('Weather resolution rejects same-named locations outside Kinshasa and accepts accent-insensitive exact matches', () => {
  const local = { name: 'Gombe', country_code: 'CD', admin1: 'Kinshasa', latitude: -4.3, longitude: 15.3 }
  const payload = { results: [{ ...local, country_code: 'NG' }, { ...local, admin1: 'Équateur' }, { ...local, name: 'Gombe Nord' }, local] }
  assert.deepEqual(sizingWeather.selectWeatherPlace(payload, 'Gombe'), local)
  assert.equal(sizingWeather.selectWeatherPlace({ results: [{ ...local, country_code: 'NG' }] }, 'Gombe'), undefined)
  assert.equal(sizingWeather.selectWeatherPlace({ results: [{ ...local, latitude: null }] }, 'Gombe'), undefined)
  assert.equal(sizingWeather.selectWeatherPlace({ results: [{ ...local, name: 'Ngiri Ngiri' }] }, 'Ngiri-Ngiri').name, 'Ngiri Ngiri')
})
test('Weather recap converts provider sunshine seconds to hours and never substitutes zero for missing data', () => {
  const forecast = sizingWeather.readWeatherForecast({ daily: { time: ['2026-11-09'], temperature_2m_min: [23], temperature_2m_max: [31], precipitation_probability_max: [0], sunshine_duration: [18000] } })
  assert.equal(forecast.sunshineHours, 5)
  assert.equal(forecast.rainProbability, 0)
  const incomplete = sizingWeather.readWeatherForecast({ daily: { time: ['2026-11-09'], temperature_2m_min: [23], precipitation_probability_max: [120], sunshine_duration: [null] } })
  assert.equal(incomplete.sunshineHours, null)
  assert.equal(incomplete.rainProbability, null)
  assert.equal(incomplete.temperatureMax, null)
  assert.throws(() => sizingWeather.readWeatherForecast({ daily: { time: ['2026-11-09'] } }))
})
test('Sizing accepts phone or email without a postnom, and keeps all provided name parts', () => {
  const customer = { firstName: 'Aline', lastName: 'Kabeya', phone: '+243 81 234 5678', commune: 'Gombe', neighborhood: 'Fleuve' }
  assert.equal(sizingCustomer.sizingCustomerError(customer), undefined)
  assert.equal(sizingCustomer.sizingCustomerError({ ...customer, phone: '', email: 'aline@example.com' }), undefined)
  assert.ok(sizingCustomer.sizingCustomerError({ ...customer, phone: '', email: '' }))
  assert.ok(sizingCustomer.sizingCustomerError({ ...customer, email: 'invalid-email' }))
  assert.ok(sizingCustomer.sizingCustomerError({ ...customer, firstName: ' ' }))
  assert.ok(sizingCustomer.sizingCustomerError({ ...customer, neighborhood: ' ' }))
  assert.equal(sizingCustomer.sizingCustomerName({ ...customer, postName: 'Ilunga' }), 'Aline Kabeya Ilunga')
})
test('Legacy addresses retain their reference without inventing street, quartier or number', () => {
  const original = dossier(), before = JSON.stringify(original)
  assert.deepEqual(addressRules.commissioningAddressDetails(original), { commune: 'Gombe', neighborhood: '', street: '', number: '' })
  assert.equal(addressRules.commissioningAddressDetails({ zone: 'Kinshasa' }).commune, '')
  assert.equal(addressRules.commissioningAddressDetails({ zone: 'Autre ville' }).commune, '')
  assert.equal(JSON.stringify(original), before)
})
const move = (record, patch, target, allowed = true) => commissioning.advanceCommissioning(record, { ...record, ...patch }, target, '2026-11-02T12:00:00Z', 'Responsable test', allowed)
test('Structured address fields and the independent reference survive saving and stage changes', () => {
  const original = dossier(), addressDetails = { commune: 'Limete', neighborhood: 'Industriel', street: '12e Rue', number: '12B' }
  const saved = move(original, { addressDetails, zone: addressDetails.commune })
  const restored = JSON.parse(JSON.stringify(saved))
  const planned = move(restored, { technicianId: 'T1', scheduledDate: '2026-11-10', workflow: { ...restored.workflow, timeSlot: '08:00 – 12:00' } }, 'Planifiée')
  assert.deepEqual(planned.addressDetails, addressDetails)
  assert.equal(planned.address, original.address)
  assert.equal(planned.zone, 'Limete')
  assert.equal(original.addressDetails, undefined)
  const copied = addressRules.commissioningAddressDetails(planned)
  copied.number = '99'
  assert.equal(planned.addressDetails.number, '12B')
})
const prepared = () => {
  const record = dossier()
  return move(record, { technicianId: 'T1', scheduledDate: '2026-11-05', workflow: { ...record.workflow, timeSlot: '08:00 – 12:00' } }, 'Planifiée')
}
const observedReadings = { source: 'demo', production: '358', battery: '25.4', consumption: '774', observedAt: '2026-11-02T12:00', communicationConfirmed: true, gpsConfirmed: true }
test('Plan to completion is explicit, authorized, immutable and retains completion provenance', () => {
  const original = dossier(), before = JSON.stringify(original), planned = prepared()
  assert.throws(() => move(planned, {}, 'Terminée'), /Confirmez/)
  assert.throws(() => move(planned, { workflow: { ...planned.workflow, finalConfirmed: true } }, 'Terminée', false), /profil/)
  const done = move(planned, { workflow: { ...planned.workflow, finalConfirmed: true } }, 'Terminée')
  assert.equal(done.status, 'Terminée')
  assert.equal(done.history.length, 2)
  assert.equal(done.workflow.validatedBy, 'Responsable test')
  assert.equal(done.workflow.validatedAt, '2026-11-02T12:00:00Z')
  assert.equal(JSON.stringify(original), before)
  assert.throws(() => move(done, { note: 'Changed' }), /déjà terminé/)
})
test('Overdue records can be rescheduled or completed, but lateness cannot be set manually', () => {
  const planned = prepared(), before = JSON.stringify(planned)
  assert.equal(commissioning.commissioningStatus(planned, '2026-11-09'), 'En retard')
  assert.throws(() => move(planned, {}, 'En retard'), /planification/)
  const late = { ...planned, status: 'En retard' }
  const replanned = commissioning.advanceCommissioning(late, { ...late, scheduledDate: '2026-11-12' }, 'Planifiée', '2026-11-09T12:00:00Z', 'Responsable')
  assert.equal(commissioning.commissioningStatus(replanned, '2026-11-09'), 'Planifiée')
  assert.equal(commissioning.commissioningDelayDays(replanned, '2026-11-09'), 0)
  const done = move(late, { workflow: { ...late.workflow, finalConfirmed: true } }, 'Terminée')
  assert.equal(commissioning.commissioningStatus(done, '2026-11-09'), 'Terminée')
  assert.equal(JSON.stringify(planned), before)
  assert.throws(() => commissioning.advanceCommissioning(planned, { ...planned, scheduledDate: '2026-11-08' }, 'Planifiée', '2026-11-09T12:00:00Z', 'Responsable'), /aujourd’hui/)
})
test('Park handoff preserves identity and optional readings without inventing monitoring or GPS', () => {
  const planned = prepared()
  assert.throws(() => parkProjection.commissionedInstallation(planned), /terminée/)
  const done = move(planned, { latitude: '', longitude: '', checks: [], workflow: { ...planned.workflow, finalConfirmed: true } }, 'Terminée')
  const entry = parkProjection.commissionedInstallation(done)
  assert.equal(entry.summary.id, done.installationId)
  assert.equal(entry.commissioningId, done.id)
  assert.equal(entry.readings, null)
  assert.equal(entry.summary.boxPosition, 'Position indisponible')
  assert.equal(entry.summary.boxIntegrity, 'Données indisponibles')
  assert.equal(entry.summary.last, 'Flux de monitoring non connecté')
  const withReadings = parkProjection.commissionedInstallation({ ...done, workflow: { ...done.workflow, readings: observedReadings } })
  assert.equal(withReadings.readings.source, 'demo')
})
test('All seven legacy statuses migrate without losing work, quote, evidence, hold reason or readings', () => {
  for (const status of ['À planifier', 'Planifiée', 'En cours', 'En attente', 'Installée', 'Mise en service', 'Validée']) {
    const old = { ...prepared(), status, note: 'Rapport existant', holdReason: 'Matériel indisponible', evidence: [{ name: 'Photo' }], acceptedQuote: { id: 'Q1' }, workflow: { ...prepared().workflow, readings: observedReadings, site: ['arrival', 'panels'] } }
    const before = JSON.stringify(old), migrated = commissioning.normalizeCommissioningRecord(old)
    assert.equal(migrated.status, status === 'Validée' ? 'Terminée' : status === 'À planifier' ? 'À planifier' : 'Planifiée')
    assert.equal(migrated.note, old.note)
    assert.deepEqual(migrated.workflow, old.workflow)
    assert.deepEqual(migrated.evidence, old.evidence)
    assert.equal(migrated.holdReason, old.holdReason)
    assert.deepEqual(migrated.acceptedQuote, old.acceptedQuote)
    assert.equal(JSON.stringify(old), before)
    assert.deepEqual(commissioning.normalizeCommissioningRecord(migrated), migrated)
  }
  const missing = commissioning.normalizeCommissioningRecord({ ...prepared(), status: 'En attente', scheduledDate: '', workflow: undefined })
  assert.equal(missing.status, 'À planifier')
  assert.equal(missing.workflow.readings, null)
})
const incident = { installationId: 'INS-1', category: 'production', zone: 'Gombe' }
const ticket = { ...incident, ticketId: 'INT-1', status: 'Nouveau', technicianId: '', cause: '', solution: '', scheduledDate: '', holdReason: '', closureVerified: false }
test('The same open incident reuses its ticket, including pending closure; closed incidents allow recurrence', () => {
  assert.equal(interventions.openIncidentTicket([ticket], incident), ticket)
  assert.ok(interventions.openIncidentTicket([{ ...ticket, status: 'Résolu' }], incident))
  assert.equal(interventions.openIncidentTicket([{ ...ticket, status: 'Clôturé' }], incident), undefined)
  assert.equal(interventions.openIncidentTicket([ticket], { ...incident, category: 'communication' }), undefined)
})
const person = { id: 'T1', name: 'Amina', zones: ['Gombe'], skills: ['production'], available: true }
test('Assignment checks zone, skill, availability and capacity; the least busy eligible person wins', () => {
  const team = [person, { ...person, id: 'T2', name: 'Joël' }, { ...person, id: 'wrong-zone', zones: ['Limete'] }, { ...person, id: 'wrong-skill', skills: ['communication'] }, { ...person, id: 'unavailable', available: false }]
  const work = [{ ...ticket, technicianId: 'T1', status: 'En cours' }]
  assert.deepEqual(interventions.matchingTechnicians(incident, team, work).map(item => item.id), ['T2', 'T1'])
  assert.equal(interventions.matchingTechnicians(incident, [person], Array.from({ length: 4 }, () => work[0])).length, 0)
  assert.equal(interventions.matchingTechnicians(incident, [{ ...person, available: false }], []).length, 0)
})
test('Tickets cannot start unassigned, plan without a date, or bypass resolution', () => {
  assert.ok(interventions.interventionTransitionError(ticket, 'Clôturé'))
  assert.ok(interventions.interventionTransitionError({ ...ticket, status: 'Affecté' }, 'En cours'))
  assert.ok(interventions.interventionTransitionError({ ...ticket, status: 'Affecté', technicianId: 'T1' }, 'Intervention planifiée'))
  assert.ok(interventions.interventionTransitionError({ ...ticket, status: 'Affecté', technicianId: 'T1', scheduledDate: '2026-11-01', mode: 'Sur site', latitude: '', longitude: '' }, 'Intervention planifiée'))
  assert.ok(interventions.interventionTransitionError({ ...ticket, status: 'En cours', technicianId: 'T1' }, 'Résolu'))
})
test('Closure needs a documented cause, solution and verification; editing a resolved ticket retains these requirements', () => {
  const resolved = { ...ticket, status: 'Résolu', cause: 'Usage confirmé', solution: 'Vérification avec le client' }
  assert.ok(interventions.interventionTransitionError(resolved, 'Clôturé'))
  assert.equal(interventions.interventionTransitionError({ ...resolved, closureVerified: true }, 'Clôturé'), undefined)
  assert.ok(interventions.interventionTransitionError({ ...resolved, cause: '' }, 'Résolu'))
})
test('Installation intervention history shows completed records for that installation, latest resolution first', () => {
  const earlier = { at: '2026-11-01T14:00:00Z', action: 'Statut : Résolu.', author: 'Amina' }
  const latest = { at: '2026-11-02T14:00:00Z', action: 'Statut : Résolu.', author: 'Joël' }
  const base = { ...ticket, installationId: 'INS-1', detectedAt: '2026-11-01T08:00:00Z' }
  const rows = interventions.completedInstallationInterventions([
    { ...base, ticketId: 'old', status: 'Clôturé', history: [earlier] },
    { ...base, ticketId: 'other-site', installationId: 'INS-2', status: 'Clôturé', history: [latest] },
    { ...base, ticketId: 'reopened', status: 'En cours', history: [earlier] },
    { ...base, ticketId: 'undated', status: 'Clôturé', history: [{ ...latest, at: 'invalid' }] },
    { ...base, ticketId: 'latest', status: 'Résolu', history: [latest, earlier] },
  ], 'INS-1')
  assert.deepEqual(rows.map(row => row.ticket.ticketId), ['latest', 'old', 'undated'])
  assert.equal(rows[0].resolution.author, 'Joël')
  assert.equal(rows[2].resolution, undefined)
})
test('Both new routes are available exactly once to every existing role', () => {
  for (const profile of navigation.workspaceProfiles) for (const route of ['/mise-en-service', '/interventions']) {
    assert.equal(navigation.workspaceNavigation[profile.id].filter(item => item.to === route).length, 1)
    assert.equal(navigation.profileCanAccessPath(profile.id, route), true)
  }
})
const healthyInstallation = { id: 'INS-1', status: 'normal', global: 'En bon état', production: 'Normale', consumption: 'Normale', positionNeedsCheck: false, integrityNeedsCheck: false, lastDataAgeMinutes: 2 }
const overviewRecords = {
  quotes: ['Brouillon','Finalisé','Partagé','Expiré','Accepté','Refusé'].map((status,index)=>({id:`Q${index}`,status})),
  commissions: ['À planifier','Planifiée','Planifiée','Terminée'].map((status,index)=>({id:`C${index}`,status,scheduledDate:index===1?'2026-11-05':'2026-11-15'})),
  installations: [healthyInstallation,{...healthyInstallation,id:'INS-2',status:'watch',production:'Plus faible'},{...healthyInstallation,id:'INS-3',status:'critical',global:'Critique'},{...healthyInstallation,id:'INS-4',status:'critical',global:'Données indisponibles',lastDataAgeMinutes:1441}],
  tickets: [
    {...ticket,ticketId:'T1',status:'En cours',priority:'Critique',technicianId:'T1',detectedAt:'2026-10-29'},
    {...ticket,ticketId:'T2',status:'En attente',priority:'Haute',detectedAt:'2026-10-29'},
    {...ticket,ticketId:'T3',status:'Résolu',priority:'Critique',detectedAt:'2026-10-29'},
    {...ticket,ticketId:'T4',status:'Clôturé',priority:'Critique',detectedAt:'2026-10-29'},
  ],
}
test('Dashboard counts the four actionable pipelines without including finished records', () => {
  const overview = dashboard.getDashboardOverview(overviewRecords, '2026-11-09')
  assert.equal(overview.quotesToFollow.length,4)
  assert.equal(overview.sharedQuotes,1)
  assert.equal(overview.draftQuotes,1)
  assert.equal(overview.commissionsOpen.length,3)
  assert.equal(overview.commissionsToPlan,1)
  assert.equal(overview.commissionsLate,1)
  assert.equal(overview.ticketsOpen.length,2)
  assert.equal(overview.ticketsToClose.length,1)
  assert.equal(overview.unassignedTickets,1)
  assert.equal(overview.criticalTickets,1)
})
test('Missing telemetry stays distinct from a confirmed critical installation', () => {
  const overview = dashboard.getDashboardOverview(overviewRecords, '2026-11-09')
  assert.equal(overview.installationsToCheck.length,3)
  assert.equal(overview.criticalInstallations,1)
  assert.equal(overview.installationsWithoutData,1)
  assert.deepEqual(overview.installationsToCheck.slice(0,2).map(item=>item.id),['INS-3','INS-4'])
})
test('Dashboard highlights validation, critical tickets and the unassigned queue without mutating module lists', () => {
  const before = JSON.stringify(overviewRecords)
  const overview = dashboard.getDashboardOverview(overviewRecords, '2026-11-09')
  assert.deepEqual(overview.commissionsOpen.slice(0,2).map(item=>item.status),['En retard','À planifier'])
  assert.deepEqual(overview.ticketsToHandle.map(item=>item.ticketId),['T1','T2','T3'])
  assert.equal(JSON.stringify(overviewRecords),before)
})
test('Dashboard recalculates completed work and handles empty workspaces', () => {
  const updated = dashboard.getDashboardOverview({...overviewRecords,commissions:overviewRecords.commissions.map(item=>({...item,status:'Terminée'})),tickets:overviewRecords.tickets.map(item=>({...item,status:'Clôturé'}))}, '2026-11-09')
  assert.equal(updated.commissionsOpen.length,0)
  assert.equal(updated.commissionsLate,0)
  assert.equal(updated.ticketsOpen.length,0)
  assert.equal(updated.ticketsToHandle.length,0)
  const empty = dashboard.getDashboardOverview({quotes:[],commissions:[],installations:[],tickets:[]}, '2026-11-09')
  assert.equal(empty.quotesToFollow.length+empty.commissionsOpen.length+empty.installationsToCheck.length+empty.ticketsToHandle.length,0)
})

const reports = loadTypescript('src/domain/reports.ts')
const exportsLib = loadTypescript('src/shared/lib/tabular-export.ts')
const reportRows = [
  {id:'Q1',module:'quotes',client:'École',zone:'Gombe',status:'Accepté',date:'2026-08-31',technicianId:'',detail:'Maison',amount:300},
  {id:'Q2',module:'quotes',client:'Client',zone:'Gombe',status:'Refusé',date:'2026-09-01',technicianId:'',detail:'Entreprise',amount:100},
  {id:'C1',module:'commissioning',client:'Client',zone:'Gombe',status:'Terminée',date:'2026-10-01',technicianId:'T1',detail:'Kit',hasBox:true,boxAssociated:true,checks:4},
  {id:'P1',module:'installations',client:'Client',zone:'Gombe',status:'Sans données',date:'',technicianId:'',detail:'',missingData:true},
  {id:'T1',module:'interventions',client:'Client',zone:'Gombe',status:'En cours',date:'2026-10-30',technicianId:'',detail:'Production',priority:'Critique',mode:'Sur site'},
  {id:'T2',module:'interventions',client:'Client',zone:'Limete',status:'Clôturé',date:'2026-10-29',technicianId:'T1',detail:'Communication',priority:'Normale',mode:'À distance',resolutionHours:4},
]
const allModules = ['quotes','commissioning','installations','interventions']
test('Reports use inclusive creation cohorts while monitoring stays a current snapshot', () => {
  assert.deepEqual(reports.filterReportRows(reportRows,{...reports.emptyReportFilters,start:'2026-08-31',end:'2026-08-31'},allModules).map(row=>row.id),['Q1','P1'])
  assert.equal(reports.quoteDateKey('28 août 2026'),'2026-08-28')
  assert.equal(reports.quoteDateKey('invalid'),'')
})
test('Report zone, owner, module, status and accent-insensitive search intersect correctly', () => {
  assert.deepEqual(reports.filterReportRows(reportRows,{...reports.emptyReportFilters,zone:'Gombe',technician:'unassigned'},allModules).map(row=>row.id),['T1'])
  assert.deepEqual(reports.filterReportRows(reportRows,{...reports.emptyReportFilters,search:'ecole',status:'Accepté'},['quotes']).map(row=>row.id),['Q1'])
  assert.equal(reports.filterReportRows(reportRows,{...reports.emptyReportFilters,technician:'T1'},['quotes']).length,0)
  assert.deepEqual(reports.filterReportRows(reportRows,{...reports.emptyReportFilters,priority:'Critique'},allModules).map(row=>row.id),['T1'])
  assert.equal(reports.filterReportRows(reportRows,{...reports.emptyReportFilters,category:'integrity'},allModules).length,0)
})
test('Report ratios use explicit denominators and never invent values for empty cohorts', () => {
  const metrics=reports.calculateReportMetrics(reportRows), value=id=>metrics.find(item=>item.id===id).value
  assert.equal(value('quotes-conversion'),50); assert.equal(value('quotes-value'),400)
  assert.equal(value('commissioning-success'),100); assert.equal(value('interventions-remote'),100)
  assert.equal(value('interventions-resolution'),4); assert.equal(value('interventions-unassigned'),1)
  assert.equal(reports.calculateReportMetrics([]).find(item=>item.id==='quotes-conversion').value,null)
})
test('Report timelines group real records without treating a park snapshot as a historical event', () => {
  const before=JSON.stringify(reportRows), timeline=reports.reportTimeline(reportRows,'month')
  assert.equal(timeline.find(item=>item.date==='2026-10').counts.interventions,2)
  assert.equal(timeline.reduce((sum,item)=>sum+item.counts.installations,0),0)
  assert.equal(JSON.stringify(reportRows),before)
  assert.equal(reports.reportTimeline([{...reportRows[0],date:'2026-11-01'}],'week')[0].date,'2026-10-26')
})
test('Resolution reporting needs an explicit timestamp and uses the latest documented resolution', () => {
  const ticket={ticketId:'T',client:'C',zone:'G',technicianId:'T1',status:'Clôturé',detectedAt:'2026-10-01T10:00:00Z',problem:'Test',history:[{at:'2026-10-01T11:00:00Z',action:'Statut : Résolu.'},{at:'2026-10-01T14:00:00Z',action:'Statut : Résolu.'}]}
  assert.equal(reports.buildReportRows({quotes:[],commissions:[],installations:[],tickets:[ticket]}, '2026-11-09')[0].resolutionHours,4)
  assert.equal(reports.buildReportRows({quotes:[],commissions:[],installations:[],tickets:[{...ticket,history:[]}]}, '2026-11-09')[0].resolutionHours,undefined)
})
test('Exports escape spreadsheet content, preserve Unicode and paginate long PDF tables', () => {
  assert.ok(exportsLib.buildCsv(['A'],[['=2+2']]).includes("'=2+2"))
  assert.ok(exportsLib.buildExcelXml(['Client'],[['École & Client']]).includes('École &amp; Client'))
  const pdf=exportsLib.buildTablePdf('Report',['Reference','Detail'],Array.from({length:120},(_,i)=>['ROW-'+i,'Long description '.repeat(10)]))
  assert.ok(pdf.includes('ROW-119')); assert.ok(Number(pdf.match(/\/Count (\d+)/)[1]) > 1); assert.ok(pdf.endsWith('%%EOF'))
})

const reportAccess=loadTypescript('src/domain/report-access.ts')
const principal={role:'shop-admin',organizationId:'ORANGE',userId:'U1',shopIds:['GOMBE'],technicianId:'T1'}
const accessRows=[
  {...reportRows[0],id:'Q1',organizationId:'ORANGE',shopId:'GOMBE',shopName:'Shop Gombe',city:'Kinshasa',province:'Kinshasa',salesRepresentativeId:'U1'},
  {...reportRows[0],id:'Q2',organizationId:'ORANGE',shopId:'GOMBE',shopName:'Shop Gombe',city:'Kinshasa',province:'Kinshasa',salesRepresentativeId:'U2'},
  {...reportRows[0],id:'Q3',organizationId:'ORANGE',shopId:'LIMETE',shopName:'Shop Limete',city:'Kinshasa',province:'Kinshasa',salesRepresentativeId:'U1'},
  {...reportRows[0],id:'OTHER-TENANT',organizationId:'OTHER',shopId:'GOMBE',salesRepresentativeId:'U1'},
  {...reportRows[0],id:'UNATTACHED',organizationId:'ORANGE'},
  {...reportRows[2],id:'C1',organizationId:'ORANGE',shopId:'GOMBE',installationId:'I1',technicianId:'T1',salesRepresentativeId:'U1'},
  {...reportRows[2],id:'C2',organizationId:'ORANGE',shopId:'GOMBE',installationId:'I2',technicianId:'T2',salesRepresentativeId:'U2'},
  {...reportRows[3],id:'I1',organizationId:'ORANGE',shopId:'GOMBE',salesRepresentativeId:'U1'},
  {...reportRows[3],id:'I2',organizationId:'ORANGE',shopId:'GOMBE',salesRepresentativeId:'U2'},
  {...reportRows[4],id:'T1',organizationId:'ORANGE',shopId:'GOMBE',installationId:'I1',technicianId:'T1',salesRepresentativeId:'U1'},
]
test('Report administrators remain within their organization, including unattached records',()=>{
  const visible=reportAccess.authorizeReportRows(accessRows,{...principal,role:'admin'})
  assert.equal(visible.length,accessRows.length-1); assert.ok(visible.some(row=>row.id==='UNATTACHED'))
  assert.deepEqual(reportAccess.authorizeReportRows(accessRows,{...principal,role:'admin',userId:''}),[])
})
test('Shop report scope uses explicit ownership, not matching customer geography',()=>{
  const visible=reportAccess.authorizeReportRows(accessRows,principal)
  assert.ok(visible.length>0); assert.ok(visible.every(row=>row.shopId==='GOMBE'&&row.organizationId==='ORANGE'))
  assert.ok(!visible.some(row=>['Q3','UNATTACHED','OTHER-TENANT'].includes(row.id)))
})
test('Sales reports show the signed-in portfolio within authorized shops only',()=>{
  assert.deepEqual(reportAccess.authorizeReportRows(accessRows,{...principal,role:'sales'}).map(row=>row.id),['Q1','C1','I1','T1'])
})
test('Technician reports exclude quotes and unrelated installations even in their shop',()=>{
  assert.deepEqual(reportAccess.authorizeReportRows(accessRows,{...principal,role:'technician'}).map(row=>row.id),['C1','I1','T1'])
  assert.ok(!reportAccess.reportPermissions({...principal,role:'technician'}).modules.includes('quotes'))
  assert.deepEqual(reportAccess.authorizeReportRows(accessRows,{...principal,role:'technician',technicianId:''}),[])
})
test('Kit reporting aggregates sales within the date, shop, and account scope', () => {
  const sale = { module: 'kits', date: '2026-11-12', status: 'Solde à régler', kitSale: { quantity: 2, value: 150100, paid: 60025, balance: 90075, cancelled: false } }
  const rows = accessRows.slice(0, 4).map(row => ({ ...row, ...sale }))
  rows.push({ ...rows[0], id: 'CANCELLED', status: 'Annulée', kitSale: { ...sale.kitSale, cancelled: true } })
  for (const [role, count] of [['admin', 3], ['shop-admin', 2], ['sales', 1], ['technician', 0]]) {
    const actor = { ...principal, role }
    assert.equal(reportAccess.reportPermissions(actor).modules.includes('kits'), role !== 'technician')
    const scoped = reportAccess.authorizeReportRows(rows, actor)
    const filtered = reports.filterReportRows(scoped, { ...reports.emptyReportFilters, start: sale.date, end: sale.date }, ['kits'])
    const values = reports.calculateReportMetrics(filtered).filter(metric => metric.module === 'kits').map(metric => metric.value)
    assert.deepEqual(values, [2 * count, 1501 * count, 600.25 * count, 900.75 * count])
    assert.equal(reports.filterReportRows(scoped, { ...reports.emptyReportFilters, end: '2026-11-11' }, ['kits']).length, 0)
    const limete = reportAccess.filterReportTerritory(filtered, { province: '', city: '', shopIds: ['LIMETE'] })
    assert.equal(limete.length, role === 'admin' ? 1 : 0)
  }
})
test('Reports include assigned work and linked installations only inside the member’s shops', () => {
  const dossier = { ...accessRows.find(row => row.id === 'C1'), technicianId: 'U1', installerId: 'T1', salesRepresentativeId: 'U2' }
  const installation = { ...accessRows.find(row => row.id === 'I1'), salesRepresentativeId: 'U2' }
  const otherShop = { ...dossier, id: 'C3', shopId: 'LIMETE' }
  const rows = [...accessRows.filter(row => !['C1', 'I1'].includes(row.id)), dossier, installation, otherShop]
  for (const role of ['sales', 'technician']) {
    const visible = reportAccess.authorizeReportRows(rows, { ...principal, role })
    assert.ok(visible.some(row => row.id === 'C1'))
    assert.ok(visible.some(row => row.id === 'I1'))
    assert.ok(!visible.some(row => row.id === 'C3' || row.id === 'I2'))
    assert.equal(reports.calculateReportMetrics(visible).find(metric => metric.id === 'commissioning-total').value, 1)
  }
})
test('Territory filters and resets cannot broaden an already authorized report scope',()=>{
  const visible=reportAccess.authorizeReportRows(accessRows,principal)
  assert.deepEqual(reportAccess.filterReportTerritory(visible,{province:'',city:'',shopIds:['LIMETE']}),[])
  assert.equal(reportAccess.filterReportTerritory(visible,reportAccess.emptyReportTerritory).length,visible.length)
  assert.equal(reports.calculateReportMetrics(visible).find(item=>item.id==='quotes-total').value,2)
})
test('Directory options and network comparisons honor organization and selected territories',()=>{
  const shops=[{id:'GOMBE',organizationId:'ORANGE',name:'Shop Gombe',city:'Kinshasa',province:'Kinshasa'},{id:'LIMETE',organizationId:'ORANGE',name:'Shop Limete',city:'Kinshasa',province:'Kinshasa'},{id:'OTHER',organizationId:'OTHER',name:'Other',city:'Other',province:'Other'}]
  assert.equal(reportAccess.authorizedReportShops(shops,principal).length,1)
  const admin = { ...principal, role: 'admin' }
  const available = reportAccess.authorizedReportShops(shops, admin)
  assert.equal(available.length, 2)
  const filters = { province: 'Kinshasa', city: 'Kinshasa', shopIds: ['GOMBE', 'LIMETE'] }
  const selected = reportAccess.filterReportTerritory(reportAccess.authorizeReportRows(accessRows, admin), filters)
  const matching = reportAccess.filterReportShops(available, filters)
  assert.equal(selected.length,3)
  assert.equal(reportAccess.reportTerritorySummary(selected, matching, 'city')[0].metrics.find(metric => metric.id === 'quotes-total').value,3)
  assert.equal(reportAccess.reportTerritorySummary(selected, matching, 'shopName').length,2)
})
test('Territory comparisons calculate rates from grouped dossiers and retain scoped shops without activity',()=>{
  const shops = [
    { id: 'A', organizationId: 'ORANGE', name: 'Shop A', city: 'Kinshasa', province: 'Kinshasa' },
    { id: 'B', organizationId: 'ORANGE', name: 'Shop B', city: 'Kinshasa', province: 'Kinshasa' },
    { id: 'C', organizationId: 'ORANGE', name: 'Shop C', city: 'Lubumbashi', province: 'Haut-Katanga' },
  ]
  const rowAt = (row, shop, status) => ({ ...row, status, shopId: shop.id, shopName: shop.name, city: shop.city, province: shop.province })
  const rows = [rowAt(reportRows[0], shops[0], 'Accepté'), ...['Accepté', 'Accepté', 'Refusé'].map(status => rowAt(reportRows[0], shops[1], status)),
    ...['À planifier', 'Planifiée', 'En retard', 'Terminée'].map(status => rowAt(reportRows[2], shops[0], status))]
  const value = (territory, id) => territory.metrics.find(metric => metric.id === id).value
  const grouped = reportAccess.reportTerritorySummary(rows, shops, 'shopName')
  assert.deepEqual(grouped.map(territory => territory.label), ['Shop A', 'Shop B', 'Shop C'])
  assert.deepEqual(grouped.map(territory => value(territory, 'quotes-total')), [1, 3, 0])
  assert.deepEqual(grouped.map(territory => value(territory, 'quotes-conversion')), [100, 2 / 3 * 100, null])
  for (const id of ['unplanned', 'planned', 'ready', 'completed']) assert.equal(value(grouped[0], 'commissioning-' + id), 1)
  const city = reportAccess.reportTerritorySummary(rows, shops, 'city')[0]
  assert.equal(city.label, 'Kinshasa')
  assert.equal(value(city, 'quotes-conversion'), 75)
  assert.equal(value(city, 'commissioning-success'), 25)
  const territory = { ...reportAccess.emptyReportTerritory, province: 'Haut-Katanga' }
  const provinces = reportAccess.reportTerritorySummary(reportAccess.filterReportTerritory(rows, territory), reportAccess.filterReportShops(shops, territory), 'province')
  assert.deepEqual(provinces.map(row => row.label), ['Haut-Katanga'])
  assert.equal(value(provinces[0], 'quotes-accepted'), 0)
})
const configuration = loadTypescript('src/domain/settings.ts')
test('Settings reject invalid operational limits and preserve required workflow rules', () => {
  const defaults = configuration.defaultWorkspaceSettings
  assert.equal(configuration.workspaceSettingsError(defaults), undefined)
  for (const maximumTickets of [0, 21, 1.5, NaN]) assert.ok(configuration.workspaceSettingsError({ ...defaults, interventions: { autoAssign: true, maximumTickets } }))
  assert.ok(configuration.workspaceSettingsError({ ...defaults, monitoring: { ...defaults.monitoring, silenceHours: 0 } }))
  assert.equal(configuration.canManageOrganizationSettings('admin'), true)
  for (const role of ['shop-admin', 'sales', 'technician']) assert.equal(configuration.canManageOrganizationSettings(role), false)
})
test('Technician matching applies the saved capacity without counting resolved tickets', () => {
  const work = [{ ...ticket, technicianId: person.id, status: 'En cours' }]
  assert.equal(interventions.matchingTechnicians(incident, [person], work, 1).length, 0)
  assert.equal(interventions.matchingTechnicians(incident, [person], work, 2).length, 1)
  assert.equal(interventions.matchingTechnicians(incident, [person], [{ ...work[0], status: 'Résolu' }], 1).length, 1)
})
test('Settings persist policies, isolate role preferences and refuse shop-level policy writes', () => {
  const store = new Map()
  const original = global.localStorage
  global.localStorage = { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) }
  try {
    const repository = loadTypescript('src/features/settings/settings-repository.ts')
    const draft = repository.readWorkspaceSettings()
    draft.interventions.maximumTickets = 2
    draft.commissioning.defaultHasBox = false
    assert.throws(() => repository.saveWorkspaceSettings('shop-admin', draft))
    assert.equal(store.size, 0)
    repository.saveWorkspaceSettings('admin', draft)
    assert.equal(repository.readWorkspaceSettings().interventions.maximumTickets, 2)
    assert.equal(repository.readWorkspaceSettings().commissioning.defaultHasBox, false)
    const personal = repository.readPersonalSettings('shop-admin')
    personal.notifications.quotes = false
    repository.savePersonalSettings('shop-admin', personal)
    assert.equal(repository.readPersonalSettings('shop-admin').notifications.quotes, false)
    assert.equal(repository.readPersonalSettings('admin').notifications.quotes, true)
    store.set('djua-settings-orange-cd-v1', '{"interventions":null}')
    assert.equal(repository.readWorkspaceSettings().interventions.maximumTickets, 4)
    assert.equal(configuration.defaultWorkspaceSettings.commissioning.defaultHasBox, true)
  } finally { global.localStorage = original }
})
test('Sizing back links keep the site, solution, contact and payment steps in order for both flows', () => {
  const links = loadTypescript('src/app/route-navigation.ts')
  assert.equal(links.sizingBackNavigation('/dimensionnements/nouveau/appareils', '?scope=common').to, '/dimensionnements/nouveau/immeuble')
  for (const flow of ['building', 'direct']) {
    assert.equal(links.sizingBackNavigation('/dimensionnements/nouveau/paiement', `?flow=${flow}`).to, `/dimensionnements/nouveau/coordonnees?flow=${flow}`)
    assert.equal(links.sizingBackNavigation('/dimensionnements/nouveau/coordonnees', `?flow=${flow}`).to, `/dimensionnements/nouveau/recommandation${flow === 'building' ? '?flow=building' : ''}`)
    assert.equal(links.sizingBackNavigation('/dimensionnements/nouveau/recommandation', `?flow=${flow}`).to, `/dimensionnements/nouveau/site?flow=${flow}`)
  }
  assert.equal(links.sizingBackNavigation('/dimensionnements/nouveau/site', '?flow=building').to, '/dimensionnements/nouveau/immeuble')
  assert.equal(links.sizingBackNavigation('/dimensionnements/nouveau/site', '?flow=direct').to, '/dimensionnements/nouveau/appareils')
  assert.equal(links.sizingBackNavigation('/dimensionnements/jean/paiement', '?flow=building').to, '/dimensionnements/jean/recommandation?flow=building')
  assert.equal(links.quoteBackNavigation('/devis/OE-1/share').to, '/devis/OE-1/edit')
  assert.equal(links.quoteBackNavigation('/devis/OE-1/preview').to, '/devis/OE-1/edit')
  assert.equal(links.quoteBackNavigation('/devis'), undefined)
})
test('Sizing estimates concurrent running loads from slots, weekdays and overnight spillover', () => {
  const { sizing } = loadTypescript('src/domain/sizing.ts')
  const device = (watts, from, to, usageDays) => ({ watts, hours: 0, quantity: 1, slots: [{ from, to }], usageDays })
  assert.equal(sizing([device(2000, '08:00', '10:00', [0])]).peak, 2000)
  assert.equal(sizing([device(2000, '08:00', '10:00', [0]), device(1000, '10:00', '12:00', [0])]).peak, 2000)
  assert.equal(sizing([device(2000, '08:00', '10:00', [0]), device(1000, '09:00', '11:00', [0])]).peak, 3000)
  const sunday = device(1500, '22:00', '02:00', [6])
  assert.equal(sizing([sunday, device(900, '01:00', '02:00', [0])]).peak, 2400)
  assert.equal(sizing([sunday, device(900, '01:00', '02:00', [1])]).peak, 1500)
  const evening = sizing([device(1000, '17:00', '19:00', [0])])
  assert.equal(evening.daily, 2000)
  assert.equal(evening.night, 1000)
  assert.equal(evening.dayPercent, 50)
  const profile = { id: 'building-profile-essential', category: 'Logement', quantity: 1, period: 'Les deux' }
  assert.equal(sizing([{ ...profile, watts: 2500, hours: .4 }]).peak, 600)
  assert.equal(sizing([{ ...profile, watts: 600, hours: 1000 / 600, profileEstimate: true }]).peak, 600)
})
test('Sizing solutions keep equipment, grid requirements, and advice consistent', () => {
  const recommendations = loadTypescript('src/domain/sizing-recommendation.ts')
  const { defaultWorkspaceSettings } = loadTypescript('src/domain/settings.ts')
  const energy = { daily: 4000, night: 1500, peak: 900 }
  const expected = { backup: ['battery', 'inverter'], hybrid: ['panels', 'battery', 'inverter'], solar: ['panels', 'inverter'] }
  for (const [solution, kinds] of Object.entries(expected)) {
    const sized = recommendations.sizeRecommendation(solution, energy, defaultWorkspaceSettings.sizing)
    const items = recommendations.sizingEquipment(sized)
    assert.ok(recommendations.validSizingRecommendation(sized))
    assert.deepEqual(items.map(item => item.kind), kinds)
    assert.equal(sized.basePrice, items.reduce((price, item) => price + item.quantity * item.unitPrice, 250))
    assert.equal(recommendations.solutionRequiresGrid(solution), solution !== 'hybrid')
  }
  const connected = { connected: 'yes', connection: 'single' }
  const daytime = { daily: 2500, night: 0 }
  assert.equal(recommendations.recommendedSizingSolution(connected, daytime), 'solar')
  assert.equal(recommendations.recommendedSizingSolution(connected, { daily: 0, night: 0 }), 'hybrid')
  assert.equal(recommendations.recommendedSizingSolution(connected, energy), 'hybrid')
  assert.equal(recommendations.recommendedSizingSolution({ connected: 'no', connection: '' }, daytime), 'hybrid')
  const largeHybrid = recommendations.sizeRecommendation('hybrid', { daily: 6000, night: 2000, peak: 2000 }, defaultWorkspaceSettings.sizing)
  const battery = recommendations.sizingEquipment(largeHybrid).find(item => item.kind === 'battery')
  assert.equal(largeHybrid.batteryKwh, 10)
  assert.equal(battery.quantity, 2)
  assert.equal(battery.details, '5 kWh / module')
})
test('Backup sizing uses selected loads, and seasonal solar hours affect the array', () => {
  const { sizeBackupNeeds } = loadTypescript('src/domain/sizing-technical.ts')
  const { sizeRecommendation } = loadTypescript('src/domain/sizing-recommendation.ts')
  const { defaultWorkspaceSettings } = loadTypescript('src/domain/settings.ts')
  const appliances = [
    { id: 'pump', name: 'Pompe à eau', watts: 500, hours: 4, quantity: 1, period: 'Jour' },
    { id: 'range', name: 'Four', watts: 3000, hours: 2, quantity: 1, period: 'Jour' },
  ]
  const backup = sizeBackupNeeds(appliances, { hours: 2, applianceIds: ['pump'], startSurgeVa: 1800 })
  assert.deepEqual(backup.loads, ['Pompe à eau'])
  assert.equal(backup.energyKwh, 1)
  assert.equal(backup.motorLoad, true)
  assert.equal(sizeBackupNeeds(appliances, { hours: 8, applianceIds: ['pump'], startSurgeVa: 0 }).energyKwh, 2)
  const energy = { daily: 8000, night: 2000, peak: 3500 }
  const policy = defaultWorkspaceSettings.sizing
  const summer = sizeRecommendation('hybrid', energy, policy, { backup, seasonalSolar: { hours: 5, source: 'Site juin' } })
  const winter = sizeRecommendation('hybrid', energy, policy, { backup, seasonalSolar: { hours: 3, source: 'Site décembre' } })
  assert.ok(winter.panelCount > summer.panelCount)
  assert.equal(sizeRecommendation('backup', energy, policy, { backup }).autonomyHours, 2)
})
test('NASA POWER reference uses the lowest of twelve valid monthly irradiance means', () => {
  const { parsePowerClimatology, cachedCitySolar } = loadTypescript('src/features/solar-resource/nasa-power.ts')
  const { shopCities } = loadTypescript('src/domain/shop-location.ts')
  const parameter = 'ALLSKY_SFC_SW_DWN'
  const months = { JAN: 4.8, FEB: 4.9, MAR: 5.1, APR: 4.9, MAY: 4.4, JUN: 3.97, JUL: 4.1, AUG: 4.2, SEP: 4.4, OCT: 4.4, NOV: 4.6, DEC: 4.5, ANN: 1 }
  const payload = { header: { range: 'January 2001 - December 2025' }, parameters: { [parameter]: { units: 'kW-hr/m^2/day' } }, properties: { parameter: { [parameter]: months } } }
  const resource = parsePowerClimatology(payload, 'Kinshasa')
  assert.equal(resource.hours, 3.97)
  assert.match(resource.source, /^juin · NASA POWER · Kinshasa \(2001–2025\)$/)
  assert.equal(resource.provider, 'nasa-power')
  assert.ok(shopCities.every(city => cachedCitySolar(city)?.city === city))
  assert.equal(cachedCitySolar('inconnue'), undefined)
  assert.equal(cachedCitySolar('constructor'), undefined)
  months.JUN = -999
  assert.equal(parsePowerClimatology(payload, 'Kinshasa'), undefined)
  months.JUN = 4
  payload.parameters[parameter].units = 'W/m²'
  assert.equal(parsePowerClimatology(payload, 'Kinshasa'), undefined)
})
test('Sizing carries a known startup requirement and flags a motor with missing data', () => {
  const { sizingStartup } = loadTypescript('src/domain/sizing-technical.ts')
  const tools = [{ name: 'Pompe à eau', watts: 500, hours: 2 }]
  assert.deepEqual(sizingStartup(tools, 2800), { kva: 2.8, needsVerification: false })
  assert.deepEqual(sizingStartup(tools, 0), { kva: undefined, needsVerification: true })
  assert.equal(sizingStartup([{ ...tools[0], name: 'Télévision' }], 0).needsVerification, false)
})
test('Technical review flags complex projects and checks site, surge, usable capacity and stock', () => {
  const { sizingReviewReasons, technicalReviewError } = loadTypescript('src/domain/sizing-technical.ts')
  const technical = { solution: 'hybrid', electricity: { connected: 'yes', connection: 'single' }, requiredInverterKva: 2.5, solarTargetKwh: 2, performanceRatio: 80, batteryReserveKwh: 2, backup: { hours: 4, loads: ['Pompe'], energyKwh: 2, surgeVa: 0 } }
  assert.deepEqual(sizingReviewReasons(technical), [])
  assert.ok(sizingReviewReasons({ ...technical, electricity: { connected: 'yes', connection: 'three' }, existingEquipment: true }).length === 2)
  const equipment = { panels: { name: 'P', quantity: 2, stock: 2 }, battery: { name: 'B', quantity: 1, stock: 1 }, inverter: { name: 'I', quantity: 1, stock: 1 } }
  const review = { equipment, solarHours: 4, solarSource: 'Source avril', panelArea: 2, availableArea: 4, inverterContinuousKva: 3, inverterContinuousKw: 2.7, inverterSurgeKva: 4, phase: 'single', loadSurgeKva: 3.5, batteryUsablePercent: 80, dischargeEfficiencyPercent: 90, checked: ['site', 'compatibility', 'backup'], notes: 'Appareils vérifiés.' }
  const capacity = { panelsKw: 1, batteryKwh: 5, inverterKva: 3 }
  assert.equal(technicalReviewError(technical, review, capacity), undefined)
  assert.match(technicalReviewError(technical, { ...review, equipment: { ...equipment, battery: { ...equipment.battery, stock: 0 } } }, capacity), /stock/)
  assert.match(technicalReviewError(technical, { ...review, availableArea: 3 }, capacity), /surface/)
  assert.match(technicalReviewError(technical, { ...review, solarHours: 2 }, capacity), /production/)
  assert.match(technicalReviewError(technical, { ...review, phase: 'three' }, capacity), /phase/)
  assert.match(technicalReviewError(technical, { ...review, inverterSurgeKva: 3 }, capacity), /pointe/)
  assert.match(technicalReviewError(technical, { ...review, dischargeEfficiencyPercent: 30 }, capacity), /capacité utile/)
})
test('Reviewed installations record handover results and cannot complete with missing or failed checks', () => {
  const record = { ...dossier(), ...ready, history: [], acceptedQuote: { technicalReview: { state: 'approved' } } }
  const draft = { ...record, workflow: { ...ready.workflow, finalConfirmed: true } }
  assert.match(commissioning.commissioningTransitionError(draft, 'Terminée'), /résultat/)
  const handover = Object.fromEntries(Object.keys(commissioning.handoverChecks).map(key => [key, { outcome: 'passed', details: 'Résultat consigné' }]))
  assert.match(commissioning.commissioningTransitionError({ ...draft, workflow: { ...draft.workflow, handover: { ...handover, earthing: { outcome: 'failed', details: 'À corriger' } } } }, 'Terminée'), /non-conformités/)
  const completed = commissioning.advanceCommissioning(record, { ...draft, workflow: { ...draft.workflow, handover } }, 'Terminée', '2026-11-05T15:00:00Z', 'Test')
  assert.equal(completed.status, 'Terminée')
  assert.equal(completed.workflow.handover.earthing.author, 'Test')
  assert.equal(completed.workflow.handover.earthing.at, '2026-11-05T15:00:00Z')
})
test('Structured sizing addresses retain the street and number when passed to commissioning', () => {
  const addresses = loadTypescript('src/domain/sizing-site-address.ts')
  const siteAddress = { city: 'Lubumbashi', commune: 'Ruashi', neighborhood: 'Centre', street: 'Avenue Centrale', number: '12B' }
  assert.ok(addresses.hasSizingSiteAddress(siteAddress))
  assert.equal(addresses.hasSizingSiteAddress({ ...siteAddress, neighborhood: ' ' }), false)
  const address = addresses.formatSizingSiteAddress(siteAddress)
  assert.equal(address, 'Avenue Centrale 12B, Centre, Ruashi, Lubumbashi')
  const item = { kind: 'inverter', name: 'Onduleur', description: 'Alimentation', quantity: 1, unitPrice: 420 }
  const record = commissioning.createCommissioningFromAcceptedQuote({ id: 'OE-E2E', status: 'Accepté', client: 'Client test', phone: '', address, siteAddress, items: [item] }, [], { at: '2026-12-08', author: 'Test', hasBox: false })
  assert.equal(record.zone, 'Ruashi')
  assert.equal(record.addressDetails.number, '12B')
  assert.equal(record.acceptedQuote.address, address)
})
const contacts = loadTypescript('src/domain/client-contact.ts')
const calendarDates = loadTypescript('src/shared/lib/calendar-dates.ts')
test('Contact planning accepts today or a future date and rejects invalid dates and channels', () => {
  const today = '2026-11-03'
  for (const date of ['', '2026-11-02', '2026-02-30', '2026-13-01', 'not-a-date']) assert.ok(contacts.clientContactPlanError({ date, channel: 'Appel' }, today))
  assert.equal(contacts.clientContactPlanError({ date: today, channel: 'Appel' }, today), undefined)
  assert.equal(contacts.clientContactPlanError({ date: '2026-11-06', channel: 'WhatsApp' }, today), undefined)
  assert.ok(contacts.clientContactPlanError({ date: '2026-11-06', channel: 'Unknown' }, today))
})
test('Date shortcuts handle month, year and leap-year boundaries', () => {
  assert.equal(calendarDates.scheduleDateOffset('2026-11-30', 3), '2026-12-03')
  assert.equal(calendarDates.scheduleDateOffset('2026-12-31', 1), '2027-01-01')
  assert.equal(calendarDates.scheduleDateOffset('2028-02-28', 1), '2028-02-29')
  assert.equal(calendarDates.scheduleDateOffset('2026-11-03', 7), '2026-11-10')
})
test('Contact reminders persist separately for quotes and validated commissioning dossiers', () => {
  const store = new Map(), original = global.localStorage
  global.localStorage = { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) }
  try {
    const repository = loadTypescript('src/features/client-contact/contact-repository.ts')
    const quote = { date: '2026-11-06', channel: 'WhatsApp', note: 'Budget à confirmer', createdAt: '2026-11-03T12:00:00Z' }
    const commission = { ...quote, channel: 'Appel', note: 'Confirmer le passage' }
    repository.saveClientContactPlan('quote:Q1', quote)
    repository.saveClientContactPlan('commissioning:MES-1', commission)
    assert.deepEqual(repository.readClientContactPlan('quote:Q1'), quote)
    assert.deepEqual(repository.readClientContactPlan('commissioning:MES-1'), commission)
    assert.equal(repository.readClientContactPlan('commissioning:MES-2'), undefined)
    assert.equal(store.has('djua-commissioning-v1'), false)
  } finally { global.localStorage = original }
})
test('Planning notes remain separate from the installation report through stage changes', () => {
  const original = dossier()
  const planned = move(original, { technicianId: 'T1', scheduledDate: '2026-11-06', workflow: { ...original.workflow, timeSlot: '08:00 – 12:00', planningNote: 'Accès par le portail' } }, 'Planifiée')
  assert.equal(planned.workflow.planningNote, 'Accès par le portail')
  assert.equal(planned.workflow.timeSlot, '08:00 – 12:00')
  assert.equal(planned.note, '')
})
const quoteData = loadTypescript('src/features/quotes/data.ts')
const commissioningQuote = loadTypescript('src/features/operations/commissioning-quote.ts')
const acceptedDemo = () => ({ ...quoteData.quoteRecords['OE-2026-00839'], items: quoteData.quoteRecords['OE-2026-00839'].items.map(item => ({ ...item })) })
const createOptions = { at: '2026-11-04T12:00:00Z', author: 'Responsable test', hasBox: true }

test('Commissioning creation rejects every non-accepted quote and missing commercial items', () => {
  for (const status of ['Brouillon', 'Finalisé', 'Partagé', 'Refusé', 'Expiré']) {
    assert.throws(() => commissioning.createCommissioningFromAcceptedQuote({ ...acceptedDemo(), status }, [], createOptions), /accepté/)
  }
  assert.throws(() => commissioning.createCommissioningFromAcceptedQuote({ ...acceptedDemo(), items: [] }, [], createOptions), /équipements/)
})
test('Creation retains the accepted quote, allocates unique references and reopens duplicates', () => {
  const current = [{ ...prepared(), id: 'MES-2026-00125', installationId: 'INS-01225', quoteId: 'OTHER', status: 'En cours' }]
  const before = JSON.stringify(current), quote = acceptedDemo()
  const created = commissioning.createCommissioningFromAcceptedQuote(quote, current, createOptions)
  assert.equal(created.status, 'À planifier')
  assert.equal(created.id, 'MES-2026-00126')
  assert.equal(created.client, quote.client)
  assert.equal(created.acceptedQuote.id, quote.id)
  assert.equal(created.acceptedQuote.items.length, 6)
  quote.items[0].unitPrice = 9999
  assert.notEqual(created.acceptedQuote.items[0].unitPrice, 9999)
  assert.equal(commissioning.createCommissioningFromAcceptedQuote(acceptedDemo(), [created, ...current], createOptions), created)
  assert.equal(JSON.stringify(current), before)
  const planned = commissioning.createCommissioningFromAcceptedQuote(acceptedDemo(), [], { ...createOptions, technicianId: 'T1', scheduledDate: '2026-11-05' })
  assert.equal(planned.status, 'À planifier')
  assert.equal(move(planned, { acceptedQuote: undefined }).acceptedQuote.id, planned.quoteId)
})
test('Kit commissioning snapshots the subscription and saves a complete appointment for the team', () => {
  const { createCommissioningFromKit, commissioningInstallers, commissioningScheduleError } = commissioning
  const sale = { id: 'subscription-one', shopId: 'demo-limete', kitName: 'Kit TV', sku: 'KIT-TV', quantity: 2, sellerId: 'sales', customer: 'Client test', phone: '' }
  const planning = { scheduledDate: '2026-11-06', timeSlot: '08:00 – 12:00', installerIds: ['T1', 'T2', 'T2'] }
  const policy = { workingDays: [5], slots: ['08:00 – 12:00'] }
  assert.equal(commissioningScheduleError(planning, '2026-11-05', policy), undefined)
  assert.match(commissioningScheduleError({ ...planning, scheduledDate: '2026-11-07' }, '2026-11-05', policy), /jour de rendez-vous/)
  assert.match(commissioningScheduleError({ ...planning, timeSlot: '12:00 – 18:00' }, '2026-11-05', policy), /créneau/)
  const options = { ...createOptions, ...planning, address: '1 avenue de test', zone: 'Limete' }
  const created = createCommissioningFromKit(sale, [], options)
  assert.equal(created.status, 'Planifiée')
  assert.deepEqual(commissioningInstallers(created), ['T1', 'T2'])
  assert.equal(created.workflow.timeSlot, planning.timeSlot)
  assert.equal(created.kitSubscription.quantity, 2)
  assert.equal(commissioningQuote.withCommissioningQuote(created).acceptedQuote, undefined)
  assert.equal(createCommissioningFromKit({ ...sale, kitName: 'Autre offre' }, [created], options), created)
  assert.throws(() => createCommissioningFromKit({ ...sale, cancellation: {} }, [], options), /annulé/)
  const quoteDossier = commissioning.createCommissioningFromAcceptedQuote(acceptedDemo(), [created], options)
  assert.equal(quoteDossier.status, 'Planifiée')
  assert.notEqual(quoteDossier.installationId, created.installationId)
  const report = loadTypescript('src/domain/reports.ts')
  const access = loadTypescript('src/domain/report-access.ts')
  const [row] = report.buildReportRows({ quotes: [], commissions: [created], installations: [], tickets: [] }, '2026-11-05')
  const principal = { role: 'technician', userId: 'T2', technicianId: 'T2', organizationId: 'org', shopIds: [sale.shopId] }
  assert.equal(access.authorizeReportRows([{ ...row, organizationId: 'org' }], principal).length, 1)
  assert.equal(access.authorizeReportRows([{ ...row, organizationId: 'org' }], { ...principal, shopIds: ['demo-gombe'] }).length, 0)
})
test('Existing demo dossiers gain their own complete quote while preserving all recorded work', () => {
  const old = { ...prepared(), quoteId: 'OE-2026-01124', client: 'Maison Bolingo', address: 'Avenue de la Justice, Gombe', history: [] }
  const before = JSON.stringify(old), enriched = commissioningQuote.withCommissioningQuote(old)
  const { acceptedQuote, ...rest } = enriched
  const { acceptedQuote: oldQuote, ...oldFields } = old
  assert.deepEqual(rest, oldFields)
  assert.equal(acceptedQuote.id, old.quoteId)
  assert.equal(acceptedQuote.client, old.client)
  assert.equal(acceptedQuote.items.length, 6)
  assert.equal(acceptedQuote.source, 'demo')
  assert.equal(JSON.stringify(old), before)
  assert.equal(commissioningQuote.withCommissioningQuote(enriched), enriched)
})
test('Every selectable demo quote includes six priced lines and coherent totals', () => {
  for (const quote of Object.values(quoteData.quoteRecords)) {
    assert.equal(quote.items.length, 6, quote.id)
    assert.equal(quote.source, 'demo')
    const total = quote.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
    assert.equal(total, quote.id === 'OE-2026-00847' ? 2850 : quote.amount, quote.id)
  }
})
test('Accepted quote lookup rechecks current status and retains the chosen payment total', () => {
  const previous = global.localStorage
  let current = { status: 'Partagé', payment: 'plan', plan: 24 }
  global.localStorage = { getItem: () => JSON.stringify(current) }
  try {
    assert.equal(quoteData.getAcceptedQuotes().some(quote => quote.id === 'OE-2026-00847'), false)
    current.status = 'Accepté'
    assert.equal(quoteData.getAcceptedQuotes().find(quote => quote.id === 'OE-2026-00847').amount, 3480)
    current.payment = 'cash'
    assert.equal(quoteData.getAcceptedQuotes().find(quote => quote.id === 'OE-2026-00847').amount, 2850)
    current.status = 'Refusé'
    assert.equal(quoteData.getAcceptedQuotes().some(quote => quote.id === 'OE-2026-00847'), false)
  } finally { global.localStorage = previous }
})
checks += require('./test-settings.cjs')()
console.log(`${checks} operations, contact planning, reporting, access, settings, navigation and export checks passed.`)
