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
const interventions = loadTypescript('src/domain/interventions.ts')
const navigation = loadTypescript('src/app/navigation.ts')
const dashboard = loadTypescript('src/domain/dashboard.ts')
let checks = 0
function test(name, run) { run(); checks++; console.log('PASS', name) }
const ready = { id: 'MES-1', status: 'Installée', kit: 'Kit solaire validé', technicianId: 'T1', scheduledDate: '2026-11-01', latitude: '-4.3', longitude: '15.3', hasBox: true, boxId: 'DJB-1', checks: ['equipment', 'tests', 'handover', 'record'], holdReason: '' }
test('Commissioning cannot skip steps or plan without an installer and date', () => {
  assert.ok(commissioning.commissioningTransitionError({ ...ready, status: 'À planifier' }, 'Validée'))
  assert.ok(commissioning.commissioningTransitionError({ ...ready, status: 'À planifier', technicianId: '' }, 'Planifiée'))
  assert.ok(commissioning.commissioningTransitionError({ ...ready, status: 'À planifier', scheduledDate: '' }, 'Planifiée'))
})
test('Activation requires all checks, valid GPS and an associated box when equipped', () => {
  for (const patch of [{ checks: ['equipment'] }, { latitude: '' }, { latitude: '91' }, { longitude: '181' }, { boxId: '' }]) assert.ok(commissioning.commissioningTransitionError({ ...ready, ...patch }, 'Mise en service'))
  assert.equal(commissioning.commissioningTransitionError(ready, 'Mise en service'), undefined)
  assert.equal(commissioning.commissioningTransitionError({ ...ready, hasBox: false, boxId: '' }, 'Mise en service'), undefined)
})
test('Commissioning hold requires a reason, and final validation remains an explicit step', () => {
  assert.ok(commissioning.commissioningTransitionError(ready, 'En attente'))
  assert.equal(commissioning.commissioningTransitionError({ ...ready, holdReason: 'Accès au site indisponible' }, 'En attente'), undefined)
  assert.equal(commissioning.commissioningTransitionError({ ...ready, status: 'Mise en service' }, 'Validée'), undefined)
  assert.ok(commissioning.commissioningTransitionError({ ...ready, status: 'Validée' }, 'En cours'))
})
const parkProjection = loadTypescript('src/domain/commissioned-installations.ts')
const dossier = () => commissioning.normalizeCommissioningRecord({ ...ready, status: 'À planifier', installationId: 'INS-1', quoteId: 'Q1', client: 'Client test', phone: '+243 00', address: 'Site test', zone: 'Gombe', technicianId: '', scheduledDate: '', checks: [], note: '', evidence: [], history: [] })
const move = (record, patch, target, allowed = true) => commissioning.advanceCommissioning(record, { ...record, ...patch }, target, '2026-11-02T12:00:00Z', 'Responsable test', allowed)
const prepared = () => {
  let record = move(dossier(), { technicianId: 'T1', scheduledDate: '2026-11-05' }, 'Planifiée')
  record = move(record, { workflow: { ...record.workflow, preparation: commissioning.commissioningPreparationChecks.map(item => item.id) } }, 'En cours')
  return move(record, { checks: ['equipment'], note: 'Pose et connexions vérifiées.', workflow: { ...record.workflow, site: commissioning.commissioningSiteChecks.map(item => item.id) } }, 'Installée')
}
const observedReadings = { source: 'demo', production: '358', battery: '25.4', consumption: '774', observedAt: '2026-11-02T12:00', communicationConfirmed: true, gpsConfirmed: true }
test('Commissioning progresses through every stage and records immutable validation provenance', () => {
  const original = dossier(), before = JSON.stringify(original)
  assert.throws(() => move(original, {}, 'Planifiée'), /installateur/)
  const installed = prepared()
  const active = move(installed, { checks: commissioning.commissioningChecks.map(item => item.id) }, 'Mise en service')
  const validated = move(active, { workflow: { ...active.workflow, readings: observedReadings, finalConfirmed: true } }, 'Validée')
  assert.equal(validated.status, 'Validée')
  assert.equal(validated.history.length, 5)
  assert.equal(validated.workflow.validatedBy, 'Responsable test')
  assert.equal(validated.workflow.validatedAt, '2026-11-02T12:00:00Z')
  assert.equal(JSON.stringify(original), before)
  assert.throws(() => move(validated, { note: 'Changed' }), /déjà été validé/)
})
test('Preparation, physical work and the site report cannot be skipped', () => {
  const planned = move(dossier(), { technicianId: 'T1', scheduledDate: '2026-11-05' }, 'Planifiée')
  assert.throws(() => move(planned, {}, 'En cours'), /matériel/)
  assert.throws(() => move(planned, {}, 'Installée'), /étapes/)
  const started = move(planned, { workflow: { ...planned.workflow, preparation: ['material', 'customer', 'access'] } }, 'En cours')
  assert.throws(() => move(started, { checks: ['equipment'], note: 'Test' }, 'Installée'), /six étapes/)
  assert.throws(() => move(started, { checks: ['equipment'], workflow: { ...started.workflow, site: commissioning.commissioningSiteChecks.map(item => item.id) } }, 'Installée'), /compte rendu/)
})
test('A hold preserves partial work and resumes the interrupted stage, with replan available', () => {
  const installed = prepared()
  const partial = { ...installed, status: 'En cours', workflow: { ...installed.workflow, site: ['arrival', 'panels'] } }
  assert.throws(() => move(partial, {}, 'En attente'), /motif/)
  const held = move(partial, { holdReason: 'Matériel indisponible' }, 'En attente')
  assert.equal(held.workflow.resumeStatus, 'En cours')
  assert.deepEqual(move(held, {}, 'En cours').workflow.site, ['arrival', 'panels'])
  assert.deepEqual(move(held, { scheduledDate: '2026-11-06' }, 'Planifiée').workflow.site, ['arrival', 'panels'])
  const active = move(installed, { checks: commissioning.commissioningChecks.map(item => item.id) }, 'Mise en service')
  const heldActivation = move(active, { holdReason: 'Réception à vérifier' }, 'En attente')
  assert.equal(commissioning.nextCommissioningStatus(heldActivation.status, heldActivation.workflow.resumeStatus), 'Mise en service')
  assert.equal(move(heldActivation, {}, 'Mise en service').status, 'Mise en service')
})
test('Final validation requires the responsible role, explicit confirmation and valid readings', () => {
  const active = move(prepared(), { checks: commissioning.commissioningChecks.map(item => item.id) }, 'Mise en service')
  const confirmed = { workflow: { ...active.workflow, readings: observedReadings, finalConfirmed: true } }
  assert.throws(() => move(active, confirmed, 'Validée', false), /responsable/)
  assert.throws(() => move(active, {}, 'Validée'), /vérification finale/)
  assert.throws(() => move(active, { workflow: { ...confirmed.workflow, readings: null } }, 'Validée'), /réception/)
  for (const patch of [{ production: '-1' }, { battery: '0' }, { consumption: '' }, { observedAt: 'invalid' }, { gpsConfirmed: false }]) {
    assert.throws(() => move(active, { workflow: { ...confirmed.workflow, readings: { ...observedReadings, ...patch } } }, 'Validée'))
  }
  assert.equal(move(active, { hasBox: false, boxId: '', workflow: { ...active.workflow, finalConfirmed: true } }, 'Validée').status, 'Validée')
})
test('Park handoff preserves identity and simulated reading provenance without inventing live monitoring', () => {
  const installed = prepared()
  assert.throws(() => parkProjection.commissionedInstallation(installed), /validée/)
  const active = move(installed, { checks: commissioning.commissioningChecks.map(item => item.id) }, 'Mise en service')
  const validated = move(active, { workflow: { ...active.workflow, readings: observedReadings, finalConfirmed: true } }, 'Validée')
  const entry = parkProjection.commissionedInstallation(validated)
  assert.equal(entry.summary.id, validated.installationId)
  assert.equal(entry.summary.client, validated.client)
  assert.equal(entry.commissioningId, validated.id)
  assert.equal(entry.readings.source, 'demo')
  assert.equal(entry.summary.production, 'Apprentissage')
  assert.equal(entry.summary.last, 'Flux de monitoring non connecté')
})
test('Legacy dossiers retain recorded work without inventing sensor readings', () => {
  const legacy = { ...dossier(), status: 'Mise en service', checks: commissioning.commissioningChecks.map(item => item.id), workflow: undefined }
  const migrated = commissioning.normalizeCommissioningRecord(legacy)
  assert.equal(migrated.workflow.readings, null)
  assert.equal(migrated.workflow.finalConfirmed, false)
  assert.equal(migrated.workflow.site.length, 6)
  assert.deepEqual(commissioning.normalizeCommissioningRecord(migrated), migrated)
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
test('Both new routes are available exactly once to every existing role', () => {
  for (const profile of navigation.workspaceProfiles) for (const route of ['/mise-en-service', '/interventions']) {
    assert.equal(navigation.workspaceNavigation[profile.id].filter(item => item.to === route).length, 1)
    assert.equal(navigation.profileCanAccessPath(profile.id, route), true)
  }
})
const healthyInstallation = { id: 'INS-1', status: 'normal', global: 'En bon état', production: 'Normale', consumption: 'Normale', positionNeedsCheck: false, integrityNeedsCheck: false, lastDataAgeMinutes: 2 }
const overviewRecords = {
  quotes: ['Brouillon','Finalisé','Partagé','Expiré','Accepté','Refusé'].map((status,index)=>({id:`Q${index}`,status})),
  commissions: ['À planifier','Installée','Mise en service','Validée'].map((status,index)=>({id:`C${index}`,status,scheduledDate:''})),
  installations: [healthyInstallation,{...healthyInstallation,id:'INS-2',status:'watch',production:'Plus faible'},{...healthyInstallation,id:'INS-3',status:'critical',global:'Critique'},{...healthyInstallation,id:'INS-4',status:'critical',global:'Données indisponibles',lastDataAgeMinutes:1441}],
  tickets: [
    {...ticket,ticketId:'T1',status:'En cours',priority:'Critique',technicianId:'T1',detectedAt:'2026-10-29'},
    {...ticket,ticketId:'T2',status:'En attente',priority:'Haute',detectedAt:'2026-10-29'},
    {...ticket,ticketId:'T3',status:'Résolu',priority:'Critique',detectedAt:'2026-10-29'},
    {...ticket,ticketId:'T4',status:'Clôturé',priority:'Critique',detectedAt:'2026-10-29'},
  ],
}
test('Dashboard counts the four actionable pipelines without including finished records', () => {
  const overview = dashboard.getDashboardOverview(overviewRecords)
  assert.equal(overview.quotesToFollow.length,4)
  assert.equal(overview.sharedQuotes,1)
  assert.equal(overview.draftQuotes,1)
  assert.equal(overview.commissionsOpen.length,3)
  assert.equal(overview.commissionsToPlan,1)
  assert.equal(overview.commissionsToValidate,2)
  assert.equal(overview.ticketsOpen.length,2)
  assert.equal(overview.ticketsToClose.length,1)
  assert.equal(overview.unassignedTickets,1)
  assert.equal(overview.criticalTickets,1)
})
test('Missing telemetry stays distinct from a confirmed critical installation', () => {
  const overview = dashboard.getDashboardOverview(overviewRecords)
  assert.equal(overview.installationsToCheck.length,3)
  assert.equal(overview.criticalInstallations,1)
  assert.equal(overview.installationsWithoutData,1)
  assert.deepEqual(overview.installationsToCheck.slice(0,2).map(item=>item.id),['INS-3','INS-4'])
})
test('Dashboard highlights validation, critical tickets and the unassigned queue without mutating module lists', () => {
  const before = JSON.stringify(overviewRecords)
  const overview = dashboard.getDashboardOverview(overviewRecords)
  assert.deepEqual(overview.commissionsOpen.slice(0,2).map(item=>item.status),['Mise en service','Installée'])
  assert.deepEqual(overview.ticketsToHandle.map(item=>item.ticketId),['T1','T2','T3'])
  assert.equal(JSON.stringify(overviewRecords),before)
})
test('Dashboard recalculates completed work and handles empty workspaces', () => {
  const updated = dashboard.getDashboardOverview({...overviewRecords,commissions:overviewRecords.commissions.map(item=>({...item,status:'Validée'})),tickets:overviewRecords.tickets.map(item=>({...item,status:'Clôturé'}))})
  assert.equal(updated.commissionsOpen.length,0)
  assert.equal(updated.commissionsToValidate,0)
  assert.equal(updated.ticketsOpen.length,0)
  assert.equal(updated.ticketsToHandle.length,0)
  const empty = dashboard.getDashboardOverview({quotes:[],commissions:[],installations:[],tickets:[]})
  assert.equal(empty.quotesToFollow.length+empty.commissionsOpen.length+empty.installationsToCheck.length+empty.ticketsToHandle.length,0)
})

const reports = loadTypescript('src/domain/reports.ts')
const exportsLib = loadTypescript('src/shared/lib/tabular-export.ts')
const reportRows = [
  {id:'Q1',module:'quotes',client:'École',zone:'Gombe',status:'Accepté',date:'2026-08-31',technicianId:'',detail:'Maison',amount:300},
  {id:'Q2',module:'quotes',client:'Client',zone:'Gombe',status:'Refusé',date:'2026-09-01',technicianId:'',detail:'Entreprise',amount:100},
  {id:'C1',module:'commissioning',client:'Client',zone:'Gombe',status:'Validée',date:'2026-10-01',technicianId:'T1',detail:'Kit',hasBox:true,boxAssociated:true,checks:4},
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
  assert.equal(reports.buildReportRows({quotes:[],commissions:[],installations:[],tickets:[ticket]})[0].resolutionHours,4)
  assert.equal(reports.buildReportRows({quotes:[],commissions:[],installations:[],tickets:[{...ticket,history:[]}]})[0].resolutionHours,undefined)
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
test('Territory filters and resets cannot broaden an already authorized report scope',()=>{
  const visible=reportAccess.authorizeReportRows(accessRows,principal)
  assert.deepEqual(reportAccess.filterReportTerritory(visible,{province:'',city:'',shopIds:['LIMETE']}),[])
  assert.equal(reportAccess.filterReportTerritory(visible,reportAccess.emptyReportTerritory).length,visible.length)
  assert.equal(reports.calculateReportMetrics(visible).find(item=>item.id==='quotes-total').value,2)
})
test('Directory options and network comparisons honor organization and selected territories',()=>{
  const shops=[{id:'GOMBE',organizationId:'ORANGE',name:'Shop Gombe',city:'Kinshasa',province:'Kinshasa'},{id:'LIMETE',organizationId:'ORANGE',name:'Shop Limete',city:'Kinshasa',province:'Kinshasa'},{id:'OTHER',organizationId:'OTHER',name:'Other',city:'Other',province:'Other'}]
  assert.equal(reportAccess.authorizedReportShops(shops,principal).length,1)
  assert.equal(reportAccess.authorizedReportShops(shops,{...principal,role:'admin'}).length,2)
  const selected=reportAccess.filterReportTerritory(reportAccess.authorizeReportRows(accessRows,{...principal,role:'admin'}),{province:'Kinshasa',city:'Kinshasa',shopIds:['GOMBE','LIMETE']})
  assert.equal(selected.length,3); assert.equal(reportAccess.reportTerritorySummary(selected,'city')[0].quotes,3)
  assert.equal(reportAccess.reportTerritorySummary(selected,'shopName').length,2)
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
test('The extracted workspace keeps sizing and quote back links in their existing flows', () => {
  const links = loadTypescript('src/app/route-navigation.ts')
  assert.equal(links.sizingBackNavigation('/dimensionnements/nouveau/appareils', '?scope=common').to, '/dimensionnements/nouveau/immeuble')
  assert.equal(links.sizingBackNavigation('/dimensionnements/nouveau/coordonnees', '?flow=building').to, '/dimensionnements/nouveau/immeuble')
  assert.equal(links.sizingBackNavigation('/dimensionnements/jean/paiement', '?flow=building').to, '/dimensionnements/jean/recommandation?flow=building')
  assert.equal(links.quoteBackNavigation('/devis/OE-1/share').to, '/devis/OE-1/edit')
  assert.equal(links.quoteBackNavigation('/devis/OE-1/preview').to, '/devis/OE-1/edit')
  assert.equal(links.quoteBackNavigation('/devis'), undefined)
})
console.log(`${checks} operations, reporting, access, settings, navigation and export checks passed.`)
