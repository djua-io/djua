const assert = require('node:assert/strict')
const path = require('node:path')
module.exports = function settingsChecks() {
 const settings = require(path.resolve('src/domain/settings.ts'))
 const repository = require(path.resolve('src/features/settings/settings-repository.ts'))
 const numbering = require(path.resolve('src/features/settings/document-numbering.ts'))
 const quotes = require(path.resolve('src/features/quotes/configured-quotes.ts'))
 const { configuredQuoteExportRows } = require(path.resolve('src/features/quotes/quote-document-data.ts'))
 const sizing = require(path.resolve('src/domain/sizing.ts'))
 const notification = require(path.resolve('src/domain/notifications.ts'))
 const interventions = require(path.resolve('src/domain/interventions.ts'))
 const commissioning = require(path.resolve('src/domain/commissioning.ts'))
 let count=0
 const test=(label,run)=>{run();count++;console.log('PASS',label)}
 const clone=()=>structuredClone(settings.defaultWorkspaceSettings)
 const inStore=run=>{const original=global.localStorage,store=new Map();global.localStorage={getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)};try{return run(store)}finally{global.localStorage=original}}
 test('Settings migration preserves old client values and adds independent nested defaults',()=>{
  const old={organization:{name:'Client A'},interventions:{maximumTickets:2}}
  const value=settings.mergeSettings(settings.defaultWorkspaceSettings,old)
  assert.equal(value.organization.name,'Client A');assert.equal(value.organization.timezone,'Africa/Kinshasa');assert.equal(value.interventions.maximumTickets,2)
  value.directory.team[0].name='Changed';assert.equal(settings.defaultWorkspaceSettings.directory.team[0].name,'Amina Kabongo')
 })
 test('Invalid stored account preferences recover safely while older valid profiles retain their name',()=>inStore(store=>{
  store.set('djua-preferences-chris-admin-v1',JSON.stringify({name:'Client Admin',email:'admin@example.com'}))
  assert.equal(repository.readPersonalSettings('admin').name,'Client Admin')
  store.set('djua-preferences-chris-admin-v1',JSON.stringify({name:42,email:'admin@example.com',timezone:'invalid'}))
  assert.deepEqual(repository.readPersonalSettings('admin'),settings.defaultPersonalSettings)
 }))
 test('Policy validation refuses the last admin removal, duplicate contacts, invalid templates and missing recipients',()=>{
  const value=clone();value.directory.members=value.directory.members.filter(m=>m.role!=='admin');assert.match(settings.workspaceSettingsError(value),/administrateur actif/)
  const duplicate=clone();duplicate.directory.members[1].email=duplicate.directory.members[0].email;assert.match(settings.workspaceSettingsError(duplicate),/unique/)
  const template=clone();template.templates.forEach(t=>t.active=false);assert.match(settings.workspaceSettingsError(template),/modèle de devis/)
  const recipient=clone();recipient.notifications.rules[0].roles=[];assert.match(settings.workspaceSettingsError(recipient),/destinataire/)
 })
 test('Planning policies reject overlapping slots, empty work weeks and unsupported currencies',()=>{
  const slots=clone();slots.commissioning.slots=['08:00 – 12:00','11:00 – 14:00'];assert.match(settings.workspaceSettingsError(slots),/chevaucher/)
  const days=clone();days.commissioning.workingDays=[];assert.ok(settings.workspaceSettingsError(days))
  const currency=clone();currency.documents.currency='ZZZ';assert.ok(settings.workspaceSettingsError(currency))
 })
 test('Imported configuration rejects malformed nested types without mutating saved configuration',()=>inStore(store=>{
  const good=clone();repository.saveWorkspaceSettings('admin',good);const before=store.get('djua-settings-orange-cd-v1')
  assert.throws(()=>repository.parseSettingsImport(JSON.stringify({...good,directory:{...good.directory,members:'bad'}})))
  assert.throws(()=>repository.parseSettingsImport(JSON.stringify({...good,monitoring:{...good.monitoring,productionEnabled:'yes'}})))
  assert.equal(store.get('djua-settings-orange-cd-v1'),before)
 }))
 test('Saved configuration is audited only after successful validation and respects role boundaries',()=>inStore(store=>{
  const next=clone();next.organization.website='https://client-a.example.test';repository.saveWorkspaceSettings('admin',next)
  assert.deepEqual(repository.readWorkspaceSettings().audit[0].sections,['organization'])
  const before=store.get('djua-settings-orange-cd-v1');next.quotes.cashEnabled=false;next.quotes.planEnabled=false
  assert.throws(()=>repository.saveWorkspaceSettings('admin',next));assert.equal(store.get('djua-settings-orange-cd-v1'),before)
  assert.throws(()=>repository.saveWorkspaceSettings('shop-admin',clone()));assert.equal(store.get('djua-settings-orange-cd-v1'),before)
 }))
 test('Numbering avoids historical collisions, advances per type and resets only in a new configured period',()=>inStore(()=>{
  const s=clone();s.numbering.quoteNext=1;s.numbering.reset='year';s.numbering.includeShop=true;repository.saveWorkspaceSettings('admin',s)
  const one=numbering.nextDocumentReference('quote',['OE-GOM-2026-00001'],'2026-11-10')
  assert.equal(one,'OE-GOM-2026-00002');assert.equal(numbering.nextDocumentReference('quote',[],'2026-11-11'),'OE-GOM-2026-00003')
  assert.equal(numbering.nextDocumentReference('quote',[],'2027-01-01'),'OE-GOM-2027-00001')
  assert.equal(numbering.nextDocumentReference('intervention',[],'2026-11-10'),'INT-GOM-2026-00189')
 }))
 test('Finance policy applies conversion, fees, VAT, deposits and exact final-installment rounding',()=>{
  const s=clone();s.documents.currency='EUR';s.documents.exchangeRate=.9;s.quotes.installationIncluded=false;s.quotes.installationFee=150;s.quotes.vat=18;s.quotes.pricesIncludeVat=false;s.quotes.depositPercent=20
  const p=settings.paymentExample(3000,s);assert.equal(p.total,3363);assert.equal(p.deposit,672.6)
  assert.ok(Math.abs(p.deposit+p.monthly*(p.duration-1)+p.lastMonthly-p.totalPayable)<.000001)
  s.quotes.annualInterest=12;assert.ok(settings.paymentExample(3000,s).totalPayable>p.totalPayable)
 })
 test('Sizing changes solar, storage and inverter recommendations using the saved policy',()=>{
  const items=[{id:'1',name:'Load',category:'Autres',watts:1000,hours:8,quantity:1,period:'Nuit'}]
  const s=clone(),base=sizing.sizingSystemSummary(items,s.sizing)
  s.sizing.autonomyDays=3;s.sizing.solarHours=2;s.sizing.inverterMargin=80
  const next=sizing.sizingSystemSummary(items,s.sizing);assert.ok(next.solarKw>base.solarKw);assert.ok(next.batteryCapacity>base.batteryCapacity);assert.ok(next.inverterKva>=base.inverterKva)
 })
 test('New quotes retain a published policy snapshot and accepted quotes cannot be reopened',()=>inStore(store=>{
  const s=clone();s.documents.brand='Client A';s.quotes.defaultDuration=12;s.quotes.depositPercent=20;s.quotes.vat=18;s.quotes.pricesIncludeVat=false
  repository.saveWorkspaceSettings('admin',s)
  store.set('djua-sizing-customer-context-v1',JSON.stringify({firstName:'Jean',lastName:'Test',phone:'+243 810000000',email:'jean@example.test',commune:'Gombe',neighborhood:'Test',address:'Quartier Test, Gombe',locationLabel:'Gombe'}))
  store.set('djua-recommendation',JSON.stringify({system:'2.4 kWc · 5 kWh · 3 kVA',basePrice:3080,panelCount:4,panelWatts:600,batteryKwh:5,inverterKva:3}))
  const quote=quotes.createConfiguredQuote('plan');assert.equal(quote.client,'Jean Test');assert.equal(quote.policy.documents.brand,'Client A');assert.equal(quote.payment,'12 mois');assert.equal(quote.amount,3634.4)
  assert.equal(quote.items.reduce((sum,i)=>sum+i.quantity*i.unitPrice,0),3080)
  const exportRows=configuredQuoteExportRows({...quote,preliminarySizing:true})
  assert.ok(exportRows.some(([label,value])=>label==='Adresse d’installation'&&value==='Quartier Test, Gombe'))
  assert.ok(exportRows.some(([label,value])=>label==='Mensualités'&&value==='12 mois'))
  assert.ok(exportRows.some(([label,value])=>label==='Dimensionnement'&&value.includes('estimatif')))
  const withoutEquipment={...quote,policy:{...quote.policy,templateFields:quote.policy.templateFields.filter(field=>field!=='equipment')}}
  const filteredRows=configuredQuoteExportRows(withoutEquipment)
  assert.ok(!filteredRows.some(([label])=>label===quote.items.find(item=>item.kind==='battery').name))
  assert.ok(filteredRows.some(([label])=>label===quote.items.find(item=>item.kind==='installation').name))
  s.documents.brand='Client B';s.quotes.defaultDuration=24;repository.saveWorkspaceSettings('admin',s)
  assert.equal(quotes.readConfiguredQuotes()[0].policy.documents.brand,'Client A')
  assert.throws(()=>quotes.setConfiguredQuoteStatus(quote.id,'Accepté'));const edited=quotes.updateConfiguredQuoteItems(quote.id,quote.items.map(i=>({...i,unitPrice:i.unitPrice+1})));assert.equal(edited.revisions.length,1);assert.equal(edited.revisions[0].amount,quote.amount);quotes.setConfiguredQuoteStatus(quote.id,'Finalisé');assert.throws(()=>quotes.updateConfiguredQuoteItems(quote.id,quote.items));quotes.setConfiguredQuoteStatus(quote.id,'Accepté');assert.throws(()=>quotes.setConfiguredQuoteStatus(quote.id,'Brouillon'));const copy=quotes.duplicateConfiguredQuote(quote.id);assert.notEqual(copy.id,quote.id);assert.equal(copy.policy.documents.brand,'Client B');assert.equal(copy.status,'Brouillon')
 }))
 test('Expiry is derived for unaccepted local quotes and leaves accepted documents intact',()=>{
  const s=clone();s.quotes.autoExpire=true
  const q={status:'Partagé',expiresAt:'2026-11-01T00:00:00Z',policy:{quotes:s.quotes}}
  assert.equal(quotes.effectiveQuote(q,new Date('2026-11-10T12:00:00Z')).status,'Expiré')
  assert.equal(quotes.effectiveQuote({...q,status:'Accepté'},new Date('2026-11-10T12:00:00Z')).status,'Accepté')
 })
 test('A complex quote requires a technician in its shop and reopens review after an edit or copy',()=>inStore(()=>{
  const originalWindow=global.window, originalSession=global.sessionStorage
  const session=new Map()
  global.window=new EventTarget()
  global.sessionStorage={getItem:key=>session.get(key)||null,setItem:(key,value)=>session.set(key,value),removeItem:key=>session.delete(key)}
  try {
   const access=require(path.resolve('src/features/access/access-repository.ts'))
   const {sizingDraftStorage}=require(path.resolve('src/features/access/workspace.ts'))
   access.enterDemo('shop')
   const customer={firstName:'Jean',lastName:'Test',phone:'+243 810000000',email:'jean@example.test',commune:'Gombe',neighborhood:'Test',address:'Quartier Test, Gombe',locationLabel:'Gombe'}
   sizingDraftStorage.set('djua-sizing-customer-context-v1',customer)
   const recommendation={system:'0,6 kWc · 1,5 kVA',solution:'solar',basePrice:990,panelCount:1,panelWatts:600,batteryKwh:0,inverterKva:1.5}
   const technical={solution:'solar',electricity:{connected:'yes',connection:'single'},availableArea:14,shading:false,existingEquipment:false,unusualRoof:false,solarTargetKwh:1,performanceRatio:78,requiredInverterKva:1.5,batteryReserveKwh:0}
   sizingDraftStorage.set('djua-recommendation:nouveau:direct',{...recommendation,technical})
   const simple=quotes.createConfiguredQuote('cash','shop-admin','nouveau')
   assert.equal(simple.technicalReview,undefined)
   assert.equal(quotes.setConfiguredQuoteStatus(simple.id,'Finalisé').status,'Finalisé')
   sizingDraftStorage.set('djua-recommendation:nouveau:direct',{...recommendation,technical:{...technical,shading:true}})
   const complex=quotes.createConfiguredQuote('cash','shop-admin','nouveau')
   assert.equal(complex.technicalReview.state,'pending')
   assert.throws(()=>quotes.setConfiguredQuoteStatus(complex.id,'Finalisé'),/validation technique/)
   const review={equipment:{panels:{name:'Panneau solaire 600 W · Orange Solar · PS600',quantity:1,stock:2},inverter:{name:'Onduleur hybride 3 kVA · Deye · SUN-3K',quantity:1,stock:1}},solarHours:4,solarSource:'Atlas, juillet',panelArea:3,availableArea:14,inverterContinuousKva:3,inverterContinuousKw:2.7,phase:'single',inverterSurgeKva:4,loadSurgeKva:0,checked:['site','compatibility'],notes:'Matériel et surface validés.'}
   assert.throws(()=>quotes.submitConfiguredQuoteReview(complex.id,complex.updatedAt,review,true),/technicien/)
   access.enterDemo('tech')
   const changes=quotes.submitConfiguredQuoteReview(complex.id,complex.updatedAt,{...review,notes:'Confirmer la surface.'},false)
   assert.equal(changes.technicalReview.state,'changes')
   assert.throws(()=>quotes.requestConfiguredQuoteReview(complex.id),/transmis/)
   access.enterDemo('shop')
   const resubmitted=quotes.requestConfiguredQuoteReview(complex.id)
   access.enterDemo('tech')
   const technician=access.currentUser()
   const directory=access.readAccess()
   const membership=technician.shopIds
   technician.shopIds=[]
   const member=directory.users.find(user=>user.id===technician.id)
   member.shopIds=[]
   localStorage.setItem('djua-access-demo-v1',JSON.stringify(directory))
   assert.throws(()=>quotes.submitConfiguredQuoteReview(complex.id,resubmitted.updatedAt,review,true),/technicien/)
   assert.throws(()=>quotes.createConfiguredQuote('cash','technician','nouveau'),/shop autorisé/)
   member.shopIds=membership
   localStorage.setItem('djua-access-demo-v1',JSON.stringify(directory))
   const approved=quotes.submitConfiguredQuoteReview(complex.id,resubmitted.updatedAt,review,true)
   assert.equal(approved.technicalReview.authorId,'tech')
   assert.equal(approved.items.find(item=>item.kind==='inverter').unitPrice,420)
   assert.equal(approved.technicalReview.checks.inverterContinuousKw,3)
   assert.equal(approved.technicalReview.checks.inverterSurgeKva,3.3)
   assert.equal(approved.technicalReview.checks.panelArea,2.701188)
   assert.equal(approved.preliminarySizing,undefined)
   assert.throws(()=>quotes.setConfiguredQuoteStatus(complex.id,'Finalisé'),/introuvable/)
   assert.throws(()=>quotes.updateConfiguredQuoteItems(complex.id,approved.items),/introuvable/)
   sizingDraftStorage.set('djua-sizing-customer-context-v1',customer)
   sizingDraftStorage.set('djua-recommendation:nouveau:direct',{...recommendation,technical})
   const technicianQuote=quotes.createConfiguredQuote('cash','technician','nouveau')
   assert.equal(technicianQuote.shopId,'demo-gombe')
   assert.equal(technicianQuote.salesRepresentativeId,'tech')
   assert.equal(technicianQuote.createdByTechnician,true)
   assert.equal(technicianQuote.salesRepresentative,'Amina Kabongo')
   assert.equal(quotes.setConfiguredQuoteStatus(technicianQuote.id,'Finalisé').status,'Finalisé')
   assert.equal(quotes.setConfiguredQuoteStatus(technicianQuote.id,'Partagé').status,'Partagé')
   sizingDraftStorage.set('djua-recommendation:nouveau:direct',{...recommendation,technical:{...technical,shading:true}})
   const technicianComplex=quotes.createConfiguredQuote('cash','technician','nouveau')
   assert.equal(technicianComplex.technicalReview.state,'pending')
   assert.throws(()=>quotes.setConfiguredQuoteStatus(technicianComplex.id,'Finalisé'),/validation technique/)
   access.enterDemo('shop')
   const copy=quotes.duplicateConfiguredQuote(complex.id,'shop-admin')
   assert.equal(copy.technicalReview.state,'pending')
   const revised=quotes.updateConfiguredQuoteItems(complex.id,approved.items.map(item=>({...item,unitPrice:item.unitPrice+1})))
   assert.equal(revised.technicalReview.state,'pending')
   assert.throws(()=>quotes.setConfiguredQuoteStatus(complex.id,'Finalisé'),/validation technique/)
   access.enterDemo('tech')
   quotes.submitConfiguredQuoteReview(complex.id,revised.updatedAt,review,true)
   access.enterDemo('shop')
   assert.equal(quotes.setConfiguredQuoteStatus(complex.id,'Finalisé').status,'Finalisé')
  } finally {global.window=originalWindow;global.sessionStorage=originalSession}
 }))
 test('Grace days and GPS/evidence policies change only the intended operational checks',()=>{
  const record={status:'Planifiée',scheduledDate:'2026-11-08'}
  assert.equal(commissioning.commissioningStatus(record,'2026-11-10',2),'Planifiée');assert.equal(commissioning.commissioningStatus(record,'2026-11-11',2),'En retard')
  const ticket={status:'Affecté',technicianId:'T1',scheduledDate:'2026-11-11',mode:'Sur site',latitude:'',longitude:'',cause:'Cause',solution:'Solution',evidence:[]}
  assert.equal(interventions.interventionTransitionError(ticket,'Intervention planifiée',{requireGps:false,requireEvidence:false}),undefined)
  assert.match(interventions.interventionTransitionError({...ticket,status:'En cours'},'Résolu',{requireGps:false,requireEvidence:true}),/justificatif/)
  assert.ok(interventions.interventionTransitionError({...ticket,status:'Résolu',closureVerified:false},'Clôturé',{requireGps:false,requireEvidence:false}))
 })
 test('Local notifications honor role, channels, personal preferences and overnight quiet hours with critical bypass',()=>{
  const s=clone(),p=structuredClone(settings.defaultPersonalSettings)
  const rows=[{id:'I1',module:'installations',status:'Critique',client:'Test',zone:'Gombe',detail:''},{id:'M1',module:'commissioning',status:'En retard',client:'Test',zone:'Gombe',detail:''}]
  assert.equal(notification.localNotifications(rows,s,p,'admin','2026-11-10T10:00:00Z').length,2)
  s.notifications.quiet=true;assert.equal(notification.localNotifications(rows,s,p,'admin','2026-11-10T23:00:00Z').length,1)
  s.notifications.criticalBypass=false;assert.equal(notification.localNotifications(rows,s,p,'admin','2026-11-10T23:00:00Z').length,0)
  s.notifications.quiet=false;p.notifications.monitoring=false;assert.equal(notification.localNotifications(rows,s,p,'admin','2026-11-10T10:00:00Z').length,1)
  s.notifications.app=false;assert.equal(notification.localNotifications(rows,s,p,'admin','2026-11-10T10:00:00Z').length,0)
 })
 test('Configuration bundles commit account and organization with one write and survive storage failure atomically',()=>inStore(store=>{
  const first=clone(),personal=structuredClone(settings.defaultPersonalSettings);repository.saveSettingsBundle('admin',{workspace:first,personal})
  const before=store.get('djua-settings-orange-cd-v1');const originalSet=global.localStorage.setItem;global.localStorage.setItem=()=>{throw new Error('Quota exceeded')}
  first.organization.website='https://new.example.test';personal.name='New Name';assert.throws(()=>repository.saveSettingsBundle('admin',{workspace:first,personal}))
  assert.equal(store.get('djua-settings-orange-cd-v1'),before);global.localStorage.setItem=originalSet
  assert.equal(repository.readPersonalSettings('admin').name,'Chris M.')
 }))
 test('Catalogue CSV supports quoted delimiters and rejects duplicate names and invalid prices',()=>{
  const csv=require(path.resolve('src/domain/catalogue-import.ts'))
  const parsed=csv.parseCatalogueCsv('nom;marque;categorie;puissance;detail;prix\n"Panneau; spécial";Marque;Panneaux solaires;600 W;Mono;320')
  assert.equal(parsed[0].name,'Panneau; spécial');assert.equal(parsed[0].price,'320 $')
  assert.throws(()=>csv.parseCatalogueCsv('nom,marque,categorie,puissance,detail,prix\nPanneau,M,Panneaux solaires,600 W,Mono,-1'))
  assert.throws(()=>csv.parseCatalogueCsv('nom,marque,categorie,puissance,detail,prix\nPanneau,M,Panneaux solaires,600 W,Mono,1\nPanneau,M,Panneaux solaires,600 W,Mono,2'))
 })
 test('Configurable monthly duration is isolated from accepted legacy quote payment data',()=>inStore(store=>{
  const old={status:'Accepté',payment:'cash',plan:36,activities:['Accepted previously']};store.set('djua-quote',JSON.stringify(old))
  const policy=clone();policy.quotes.durations.push(18);policy.quotes.defaultDuration=18;repository.saveWorkspaceSettings('admin',policy)
  const payments=require(path.resolve('src/features/sizing/payment/payment-repository.ts'));payments.saveSizingPaymentMode('plan')
  assert.deepEqual(JSON.parse(store.get('djua-quote')),old);assert.equal(JSON.parse(store.get('djua-sizing-payment-v2')).plan,18)
 }))
 test('Concurrent settings drafts cannot silently overwrite a more recent configuration',()=>inStore(()=>{
  const old=clone(),next=clone();next.organization.website='https://updated.example.test';repository.saveWorkspaceSettings('admin',next)
  old.organization.website='https://stale.example.test';assert.throws(()=>repository.saveSettingsBundle('admin',{workspace:old,personal:structuredClone(settings.defaultPersonalSettings)}),/autre onglet/)
  assert.equal(repository.readWorkspaceSettings().organization.website,'https://updated.example.test')
 }))
 return count
}
