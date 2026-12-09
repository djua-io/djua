const assert = require('node:assert/strict')
const path = require('node:path')
const { registerHooks } = require('node:module')
registerHooks({ resolve(specifier, context, nextResolve) { return nextResolve(specifier.startsWith('.') && !path.extname(specifier) ? specifier + '.ts' : specifier, context) } })
const rules = require('../src/domain/identity-access.ts')
const repo = require('../src/features/access/access-repository.ts')
const settings = require('../src/features/settings/settings-repository.ts')
const { readCommissioningSettings, saveShopCommissioningSettings } = require('../src/features/settings/commissioning-settings-repository.ts')
const { readNotificationRules, saveShopNotificationRules } = require('../src/features/settings/notification-rules-repository.ts')
const { commissioningScheduleError, commissioningStatus } = require('../src/domain/commissioning.ts')
const { localNotifications } = require('../src/domain/notifications.ts')
const workspace = require('../src/features/access/workspace.ts')
const workspaceRules = require('../src/domain/workspace-access.ts')
const navigation = require('../src/app/navigation.ts')
const kitRules = require('../src/domain/kits.ts')
const { initialKits, tvKitId } = require('../src/features/kits/kit-fixtures.ts')
const { formatShopHours, openingMinutes, readShopHours, shopHoursError } = require('../src/domain/shop-hours.ts')
const { defaultSettingsSection, organizationCreationPath, shopCreationPath, shopUsersPath, signedInHome, userCreationPath } = require('../src/features/access/access-navigation.ts')
const storage = () => { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key), values } }
global.localStorage = storage()
global.sessionStorage = storage()
global.window = { dispatchEvent() {} }
let checks = 0
async function test(name, run) { await run(); checks++; console.log('PASS', name) }
const draft = (suffix, role = 'admin', shopIds = []) => ({ nom: 'Test', postnom: '', prenom: suffix, email: suffix + '@example.test', phone: '', role, shopIds })
const organizationDraft = {
 name: 'Itel Test', legalName: 'Itel Test SARL', country: 'République démocratique du Congo',
 phone: '+243 81 000 1234', email: ' Contact@Example.Test ', city: 'Kinshasa', avenue: 'Avenue du Commerce',
 district: 'Gombe', streetNumber: '12 bis', taxId: 'NIF-TEST', registration: 'RCCM-TEST',
}
async function main() {
 await test('Anonymous callers cannot create organizations, invite users or assign work', async () => {
  await assert.rejects(repo.createOrganization(organizationDraft, [draft('a'), draft('b')]), /Reconnectez/)
  await assert.rejects(repo.inviteUser('orange-demo', draft('a')), /Reconnectez/)
  assert.throws(() => repo.assignWork('MES-ACCES-01', 'tech'), /Reconnectez/)
 })
 repo.enterDemo('djua')
 await test('Organization onboarding requires two or three admins and commits atomically', async () => {
  await assert.rejects(repo.createOrganization(organizationDraft, [draft('a')]), /deux ou trois/)
  await assert.rejects(repo.createOrganization(organizationDraft, [draft('duplicate'), draft('duplicate')]), /déjà/)
  for (const key of Object.keys(organizationDraft)) {
   await assert.rejects(repo.createOrganization({ ...organizationDraft, [key]: ' ' }, [draft('a'), draft('b')]), /Renseignez le champ/)
  }
  await assert.rejects(repo.createOrganization({ ...organizationDraft, website: 'javascript:alert(1)' }, [draft('a'), draft('b')]), /site web valide/)
  assert.equal(repo.readAccess().organizations.length, 1)
 })
 let invitations
 await test('New organization is isolated and invitations do not persist plaintext credentials', async () => {
  invitations = await repo.createOrganization(organizationDraft, [draft('admin-one'), draft('admin-two')])
  assert.equal(invitations.length, 2)
  const data = repo.readAccess(), admin = invitations[0].user
  const registered = data.organizations.find(item => item.id === admin.organizationId)
  assert.equal(registered.name, organizationDraft.name)
  assert.deepEqual(registered.profile, {
   legalName: organizationDraft.legalName, country: organizationDraft.country, phone: organizationDraft.phone, email: 'contact@example.test',
   address: { city: 'Kinshasa', avenue: 'Avenue du Commerce', district: 'Gombe', streetNumber: '12 bis' },
   taxId: 'NIF-TEST', registration: 'RCCM-TEST', website: '',
  })
  assert.equal(rules.visibleWork(admin, data).length, 0)
  assert.equal(rules.visibleShops(admin, data).length, 0)
  assert.equal(rules.visibleUsers(admin, data).length, 2)
  assert.ok(data.secrets[admin.id].hash)
  assert.ok(![...localStorage.values.values()].some(value => value.includes(invitations[0].password)))
 })
 repo.signOut()
 await test('Temporary login is mandatory-change-only, and account activates after password change', async () => {
  const user = await repo.signIn(' ADMIN-ONE@EXAMPLE.TEST ', invitations[0].password)
  assert.equal(user.mustChangePassword, true)
  assert.throws(() => repo.createShop({ name: 'A', city: 'B', commune: 'C' }), /activé/)
  await assert.rejects(repo.changePassword(invitations[0].password, 'short'), /15/)
  await repo.changePassword(invitations[0].password, 'Une phrase de passe unique 2026')
  assert.equal(repo.currentUser().status, 'active')
  assert.equal(repo.currentUser().mustChangePassword, false)
  repo.signOut()
  await assert.rejects(repo.signIn('admin-one@example.test', invitations[0].password), /incorrect/)
  await repo.signIn('admin-one@example.test', 'Une phrase de passe unique 2026')
 })
 await test('Organization settings read registered identity and preserve its read-only fields on save and import', () => {
  const current = settings.readWorkspaceSettings()
  const { name, country, phone, email, address, legalName, taxId, registration, website } = current.organization
  assert.equal(name, organizationDraft.name)
  assert.equal(country, organizationDraft.country)
  assert.equal(phone, organizationDraft.phone)
  assert.equal(email, 'contact@example.test')
  assert.equal(address, 'Avenue du Commerce, n° 12 bis, Gombe, Kinshasa, République démocratique du Congo')
  assert.deepEqual({ legalName, taxId, registration, website }, { legalName: 'Itel Test SARL', taxId: 'NIF-TEST', registration: 'RCCM-TEST', website: '' })
  const changed = { ...current, organization: { ...current.organization, name: 'Autre nom', country: 'Autre pays', phone: '+243 81 000 1235', email: 'other@example.test', address: 'Autre adresse', website: 'https://example.test' } }
  const expected = { ...current.organization, website: changed.organization.website }
  assert.deepEqual(settings.parseSettingsImport(JSON.stringify(changed)).organization, expected)
  settings.saveWorkspaceSettings('admin', changed)
  assert.deepEqual(settings.readWorkspaceSettings().organization, expected)
 })
 let shop, technicianInvite
 await test('Org admins create their shops and scoped users, but cannot create organization admins', async () => {
  const draftShop = { name: 'Shop Itel', city: 'Kinshasa', commune: 'Gombe', address: ' 12 avenue du Commerce ', phone: '+243 81 000 1234' }
  assert.throws(() => repo.createShop({ ...draftShop, city: 'Goma' }), /commune de la ville/)
  assert.throws(() => repo.createShop({ ...draftShop, phone: 'no phone' }), /numéro de téléphone/)
  assert.throws(() => repo.createShop(draftShop, 'shop'), /administrateur de shop actif/)
  assert.equal(repo.readAccess().shops.some(item => item.name === draftShop.name), false)
  repo.createShop(draftShop)
  shop = repo.readAccess().shops.find(item => item.organizationId === invitations[0].user.organizationId)
  assert.equal(shop.address, '12 avenue du Commerce')
  assert.equal(shop.phone, draftShop.phone)
  await assert.rejects(repo.inviteUser(shop.organizationId, draft('forbidden')), /ce rôle/)
  await assert.rejects(repo.inviteUser('orange-demo', draft('cross-org', 'technician', ['demo-gombe'])), /inaccessible/)
  technicianInvite = await repo.inviteUser(shop.organizationId, { ...draft('tech-new', 'technician', [shop.id]), email: '', phone: '+243 81 000 1234' })
  assert.equal(technicianInvite.user.phone, '+243810001234')
  assert.equal(technicianInvite.user.postnom, '')
 })
 await test('An optional shop administrator is assigned together with the shop and retains prior memberships', () => {
  repo.enterDemo('org')
  const draftShop = { name: 'Shop test administrateur', city: 'Kinshasa', commune: 'Gombe', address: '12 avenue du Commerce', phone: '+243 81 000 1234' }
  const before = repo.readAccess()
  assert.throws(() => repo.createShop(draftShop, 'sales'), /administrateur de shop actif/)
  assert.equal(repo.readAccess().revision, before.revision)
  const shop = repo.createShop(draftShop, 'shop')
  const updated = repo.readAccess()
  assert.equal(updated.revision, before.revision + 1)
  assert.deepEqual(updated.users.find(user => user.id === 'shop').shopIds, ['demo-gombe', shop.id])
  assert.ok(updated.shops.some(item => item.id === shop.id))
 })
 await test('Shop admins cannot escalate roles, change other shops or remove outside memberships', () => {
  const data = repo.readAccess(), actor = data.users.find(item => item.id === 'shop'), tech = data.users.find(item => item.id === 'tech')
  assert.match(rules.userCreationError(actor, 'orange-demo', draft('org-escalation', 'admin'), data), /ce rôle/)
  assert.match(rules.userCreationError(actor, 'orange-demo', draft('outside', 'sales', ['demo-limete']), data), /accessible/)
  assert.match(rules.membershipError(actor, { ...tech, shopIds: ['demo-gombe', 'demo-limete'] }, ['demo-gombe'], data), /autre shop/)
  assert.equal(rules.visibleWork(actor, data).some(item => item.shopId === 'demo-limete'), false)
 })
 await test('Shop administrators can update assigned shop details without changing access or shop identifiers', () => {
  repo.enterDemo('shop')
  const gombe = repo.readAccess().shops.find(item => item.id === 'demo-gombe')
  const original = rules.shopProfile(gombe)
  const changes = { ...original, address: ' 21 avenue du Commerce ', phone: '+243 81 000 9876', email: 'gombe@example.test', hours: 'Lun – Ven, 09:00 – 17:00' }
  assert.throws(() => repo.updateShopProfile('demo-limete', changes, original), /ne pouvez pas/)
  assert.throws(() => repo.updateShopProfile(shop.id, changes, original), /ne pouvez pas/)
  assert.throws(() => repo.updateShopProfile(gombe.id, { ...changes, phone: 'invalide' }, original), /numéro de téléphone/)
  assert.throws(() => repo.updateShopProfile(gombe.id, { ...changes, city: 'Goma' }, original), /commune de la ville/)
  assert.deepEqual(rules.shopProfile(repo.readAccess().shops.find(item => item.id === gombe.id)), original)
  repo.updateShopProfile(gombe.id, { ...changes, active: false, code: 'OTHER', organizationId: shop.organizationId }, original)
  const saved = repo.readAccess().shops.find(item => item.id === gombe.id)
  assert.deepEqual(rules.shopProfile(saved), { ...changes, address: '21 avenue du Commerce' })
  assert.equal(saved.organizationId, gombe.organizationId)
  assert.equal(saved.active, gombe.active)
  assert.equal(saved.code, gombe.code)
  assert.throws(() => repo.updateShopProfile(gombe.id, changes, original), /version à jour/)
  repo.enterDemo('sales')
  assert.throws(() => repo.updateShopProfile(gombe.id, changes, rules.shopProfile(saved)), /ne pouvez pas/)
 })
 await test('Organization admins can edit hours on a legacy shop with no contact details', () => {
  repo.enterDemo('org')
  const existing = repo.readAccess().shops.find(item => item.id === 'demo-limete')
  const draft = { ...existing, address: '', phone: '', hours: 'Lun, 08:00 – 12:00 / 13:00 – 18:00' }
  assert.throws(() => repo.saveShop({ ...draft, name: 'Nouveau shop' }), /l’adresse et le téléphone/)
  const updated = repo.saveShop(draft, existing.id)
  assert.equal(updated.hours, draft.hours)
  assert.equal(updated.address, '')
  assert.equal(updated.phone, '')
 })
 await test('Only shop administrators can change commissioning policies for their active shops', () => {
  const id = 'demo-gombe', outside = 'demo-limete'
  const baseline = settings.readWorkspaceSettings(), original = baseline.commissioning
  const policy = { defaultHasBox: false, graceDays: 3, slots: ['09:00 – 11:00'], workingDays: [1] }
  assert.throws(() => saveShopCommissioningSettings(id, policy, original), /Seul un administrateur de shop/)
  const workspaceDraft = { ...baseline, commissioning: policy }
  settings.saveWorkspaceSettings('admin', workspaceDraft)
  assert.deepEqual(settings.parseSettingsImport(JSON.stringify(workspaceDraft)).commissioning, original)
  assert.deepEqual(settings.readWorkspaceSettings().commissioning, original)

  repo.enterDemo('shop')
  assert.throws(() => saveShopCommissioningSettings(outside, policy, original), /ses shops actifs/)
  assert.throws(() => saveShopCommissioningSettings(id, { ...policy, slots: ['09:00 – 11:00', '10:00 – 12:00'] }, original), /chevaucher/)
  assert.deepEqual(readCommissioningSettings()(id), original)
  saveShopCommissioningSettings(id, policy, original)
  assert.throws(() => saveShopCommissioningSettings(id, original, original), /autre onglet/)

  repo.enterDemo('sales')
  const commissioning = readCommissioningSettings()
  assert.deepEqual(commissioning('shop-gombe'), policy)
  assert.deepEqual(commissioning(outside), original)
  assert.deepEqual(commissioning(), original)
  assert.throws(() => saveShopCommissioningSettings(id, original, policy), /Seul un administrateur de shop/)
  const graceDays = shopId => commissioning(shopId).graceDays
  const visit = { status: 'Planifiée', scheduledDate: '2026-11-30', installerIds: ['tech'], timeSlot: policy.slots[0] }
  assert.equal(commissioningStatus({ ...visit, shopId: id }, '2026-12-02', graceDays), 'Planifiée')
  assert.equal(commissioningStatus({ ...visit, shopId: outside }, '2026-12-02', graceDays), 'En retard')
  assert.equal(commissioningScheduleError(visit, '2026-11-30', commissioning(id)), undefined)
  assert.match(commissioningScheduleError(visit, '2026-11-30', commissioning(outside)), /créneau/)
 })
 await test('Shop notification rules are scoped, validated and applied to events with that shop', () => {
  const id = 'demo-gombe', outside = 'demo-limete'
  repo.enterDemo('org')
  const baseline = settings.readWorkspaceSettings()
  const original = baseline.notifications.rules
  const edited = original.map(rule => rule.id === 'critical' ? { ...rule, roles: [...rule.roles, 'shop-admin'] } : rule)
  assert.throws(() => saveShopNotificationRules(id, edited, original), /Seul un administrateur de shop/)
  repo.enterDemo('shop')
  assert.throws(() => saveShopNotificationRules(outside, edited, original), /ses shops actifs/)
  assert.throws(() => saveShopNotificationRules(id, edited.map(rule => rule.id === 'critical' ? { ...rule, channels: [] } : rule), original), /canal valide/)
  saveShopNotificationRules(id, edited, original)
  assert.throws(() => saveShopNotificationRules(id, original, original), /autre onglet/)
  assert.deepEqual(readNotificationRules()(outside), original)
  assert.deepEqual(readNotificationRules()(id), edited)
  assert.deepEqual(settings.readWorkspaceSettings().notifications.rules, original)
  const event = { module: 'installations', status: 'Critique', client: 'Démo' }
  const events = localNotifications([{ ...event, id: 'A', shopId: id }, { ...event, id: 'B', shopId: outside }], baseline,
    settings.readPersonalSettings('shop-admin'), 'shop-admin', '2026-12-02T10:00:00Z', readNotificationRules())
  assert.deepEqual(events.map(item => item.id), ['A:Critique'])

  repo.enterDemo('org')
  baseline.notifications.rules = original.map(rule => rule.id === 'reminder' ? { ...rule, enabled: false } : rule)
  settings.saveWorkspaceSettings('admin', baseline)
  const resolved = readNotificationRules()(id)
  assert.equal(resolved.find(rule => rule.id === 'reminder').enabled, false)
  assert.ok(resolved.find(rule => rule.id === 'critical').roles.includes('shop-admin'))
 })
 await test('Assignments reject cross-organization users and pending activation, then persist for the assignee', () => {
  repo.enterDemo('shop')
  assert.throws(() => repo.assignWork('MES-ACCES-02', 'tech'), /périmètre/)
  assert.throws(() => repo.assignWork('INT-ACCES-01', 'sales'), /technicien/)
  assert.throws(() => repo.assignWork('MES-ACCES-01', technicianInvite.user.id), /membre actif/)
  repo.assignWork('MES-ACCES-01', 'tech')
  repo.enterDemo('tech')
  assert.equal(rules.visibleWork(repo.currentUser(), repo.readAccess()).length, 2)
  assert.throws(() => repo.assignWork('MES-ACCES-01', 'sales'), /périmètre/)
 })
 await test('Removing a shop or suspending a user with open assignments is blocked', () => {
  repo.enterDemo('shop')
  assert.throws(() => repo.changeMembership('tech', []), /Réaffectez/)
  assert.throws(() => repo.changeStatus('tech', 'suspended'), /Réaffectez/)
 })
 await test('Temporary credential rotation invalidates old password and existing sessions', async () => {
  const first = technicianInvite
  repo.signOut(); await repo.signIn(first.user.phone, first.password)
  const previousSession = sessionStorage.getItem('djua-access-session-v1')
  repo.enterDemo('djua')
  const second = await repo.renewInvitation(first.user.id)
  sessionStorage.setItem('djua-access-session-v1', previousSession)
  assert.equal(repo.currentUser(), null)
  await assert.rejects(repo.signIn(first.user.phone, first.password), /incorrect/)
  await repo.signIn(second.user.phone, second.password)
 })
 await test('Recovery tokens expire, are single-use, and cannot recover suspended accounts', async () => {
  repo.signOut()
  assert.equal(await repo.requestRecovery('missing@example.test'), null)
  const receipt = await repo.requestRecovery('admin-one@example.test')
  assert.ok(receipt)
  await repo.resetPassword(receipt.token, 'Encore une phrase différente 2026')
  await assert.rejects(repo.resetPassword(receipt.token, 'Un autre mot de passe 2026'), /invalide/)
  await repo.signIn('admin-one@example.test', 'Encore une phrase différente 2026')
  const expiring = await repo.requestRecovery('admin-one@example.test')
  const data = repo.readAccess(); data.recovery.forEach(item => { item.expiresAt = Date.now() - 1 }); localStorage.setItem('djua-access-demo-v1', JSON.stringify(data))
  await assert.rejects(repo.resetPassword(expiring.token, 'Un autre mot de passe 2026'), /invalide/)
 })
 await test('At least two organization admins remain; non-managers cannot create users', async () => {
  repo.enterDemo('djua')
  assert.throws(() => repo.changeStatus('org-two', 'suspended'), /deux administrateurs/)
  repo.enterDemo('sales')
  await assert.rejects(repo.inviteUser('orange-demo', draft('bad', 'technician', ['demo-gombe'])), /ce rôle/)
 })
 await test('Signed-in workspace menus and direct module routes honor the access roles', () => {
  assert.equal(defaultSettingsSection('admin'), 'organization')
  assert.equal(defaultSettingsSection('shop-admin'), 'shops')
  assert.equal(defaultSettingsSection('sales'), 'assignments')
  assert.equal(defaultSettingsSection('technician'), 'assignments')
  assert.equal(defaultSettingsSection('platform-admin'), 'organizations')
  assert.equal(signedInHome('admin'), '/rapports')
  assert.equal(navigation.signedInNavigation('admin')[0].to, '/rapports')
  assert.ok(!navigation.signedInNavigation('admin').some(item => item.to === '/dashboard'))
  assert.equal(navigation.signedInCanAccessPath('admin', '/'), false)
  assert.equal(navigation.signedInCanAccessPath('admin', '/dashboard'), false)
  assert.equal(signedInHome('shop-admin'), '/dashboard')
  assert.equal(navigation.signedInCanAccessPath('shop-admin', '/dashboard'), true)
  assert.equal(navigation.signedInCanAccessPath('admin', '/dimensionnements/nouveau'), true)
  assert.equal(navigation.signedInCanAccessPath('technician', '/dimensionnements/nouveau'), true)
  assert.equal(navigation.signedInCanAccessPath('technician', '/dimensionnements/nouveau/paiement'), true)
  assert.equal(navigation.signedInCanAccessPath('technician', '/devis/oe-2026-00847/edit'), false)
  assert.equal(navigation.signedInCanAccessPath('platform-admin', '/devis'), false)
  assert.ok(navigation.signedInNavigation('admin').some(item => item.to === '/shops'))
  assert.equal(navigation.signedInCanAccessPath('admin', '/shops/demo-gombe'), true)
  assert.equal(navigation.signedInCanAccessPath('admin', '/produits'), true)
  for (const role of ['platform-admin', 'shop-admin', 'sales', 'technician']) {
    assert.ok(!navigation.signedInNavigation(role).some(item => item.to === '/shops'))
    assert.ok(!navigation.signedInNavigation(role).some(item => item.to === '/produits'))
    assert.equal(navigation.signedInCanAccessPath(role, '/shops'), false)
    assert.equal(navigation.signedInCanAccessPath(role, '/shops/demo-gombe'), false)
    assert.equal(navigation.signedInCanAccessPath(role, '/produits/nouveau'), false)
  }
  for (const role of rules.identityRoles) {
    const flat = navigation.signedInNavigation(role).map(item => item.to).sort()
    const groups = navigation.signedInNavigationGroups(role)
    assert.equal(flat.includes(shopUsersPath), role === 'shop-admin')
    assert.equal(navigation.signedInCanAccessPath(role, shopUsersPath), role === 'shop-admin')
    assert.equal(navigation.signedInCanAccessPath(role, userCreationPath), ['admin', 'shop-admin', 'platform-admin'].includes(role))
    assert.equal(navigation.signedInCanAccessPath(role, organizationCreationPath), role === 'platform-admin')
    assert.equal(navigation.signedInCanAccessPath(role, shopCreationPath), role === 'admin')
    assert.ok(groups.every(group => group.links.length > 0))
    assert.deepEqual(groups.flatMap(group => group.links.map(item => item.to)).sort(), flat)
  }
  assert.equal(navigation.signedInCanAccessPath('shop-admin', '/installations/INS-00482/integrite'), true)
  assert.equal(workspaceRules.canViewOwnedRecord(repo.currentUser(), 'demo-gombe', 'sales'), true)
  assert.equal(workspaceRules.canViewOwnedRecord(repo.currentUser(), 'demo-gombe', 'shop'), false)
  assert.equal(workspaceRules.canViewOwnedRecord(repo.currentUser(), 'demo-limete', 'sales'), false)
 })
 await test('Shop hours preserve the legacy format and round-trip split and overnight shifts', () => {
  const existing = 'Lun – Sam, 08:00 – 18:00'
  assert.equal(formatShopHours(readShopHours(existing)), existing)
  assert.equal(readShopHours('Sur rendez-vous'), null)
  const groups = readShopHours('Lun – Ven, 8h – 12:00 / 13:00 – 18:00; Sam, 22:00 – 02:00')
  assert.equal(openingMinutes(groups[0].slots), 540)
  assert.equal(openingMinutes(groups[1].slots), 240)
  assert.deepEqual(readShopHours(formatShopHours(groups)), groups)
  assert.match(shopHoursError([{ days: [0], slots: [{ from: '08:00', to: '08:00' }] }]), /heures valides/)
  assert.equal(readShopHours('Dim, 22:00 – 02:00; Lun, 01:00 – 08:00'), null)
 })
 await test('Kit sales keep shop stock, payment balances and returns consistent', () => {
  const { applyKitCommand, kitStock, kitSaleBalance, kitSalePaid, kitsForScope } = kitRules
  const at = '2026-11-28T08:00:00.000Z'
  const shopId = 'demo-gombe', otherShop = 'demo-limete', kitId = tvKitId
  const scope = { role: 'admin', actorId: 'admin', actorName: 'Administrateur', shopIds: [shopId, otherShop], activeShopIds: [shopId, otherShop] }
  const sales = { ...scope, role: 'sales', actorId: 'sales', shopIds: [shopId], activeShopIds: [shopId] }
  const payment = { amount: 30500, method: 'Mobile Money', reference: 'TEST' }
  const paymentPlan = { firstPayment: 30500, months: 18 }
  const command = { kind: 'sale', shopId, kitId, unitPrice: 75500, quantity: 1, customer: 'Client test', phone: '', payment, paymentPlan }
  const stock = (state, shop = shopId) => kitStock(state.movements, kitId, shop)
  let state = initialKits(true)
  assert.deepEqual(initialKits(false).kits, [])
  assert.throws(() => applyKitCommand(state, sales, { ...command, shopId: otherShop }, 'outside', at), /périmètre/)
  assert.throws(() => applyKitCommand(state, sales, { ...command, quantity: 7, payment: { ...payment, amount: 30500 * 7 } }, 'over-stock', at), /stock disponible/)
  assert.throws(() => applyKitCommand(state, sales, { ...command, unitPrice: 75400 }, 'old-price', at), /prix a changé/)
  state = applyKitCommand(state, sales, command, 'sale-1', at)
  assert.equal(stock(state), 5)
  assert.equal(kitSaleBalance(state.sales[0]), 45000)
  assert.deepEqual(state.sales[0].paymentPlan, paymentPlan)
  assert.equal(applyKitCommand(state, sales, command, 'sale-1', at), state)
  assert.deepEqual(kitsForScope(state, { ...sales, actorId: 'other-seller' }).sales, [])
  assert.deepEqual(kitsForScope(state, sales).movements, [])
  assert.throws(() => applyKitCommand(state, sales, { kind: 'payment', saleId: 'sale-1', payment: { ...payment, amount: 45001 } }, 'too-much', at), /ne pas dépasser/)
  state = applyKitCommand(state, sales, { kind: 'payment', saleId: 'sale-1', payment: { ...payment, amount: 45000 } }, 'paid', at)
  assert.equal(kitSaleBalance(state.sales[0]), 0)
  assert.equal(kitSalePaid(state.sales[0]), 75500)
  const cancel = { kind: 'cancel', saleId: 'sale-1', reason: 'Retour client' }
  assert.throws(() => applyKitCommand(state, sales, cancel, 'unauthorized', at), /administrateur/)
  state = applyKitCommand(state, scope, cancel, 'return', at)
  assert.deepEqual([stock(state), stock(state, otherShop)], [6, 2])
  assert.throws(() => applyKitCommand(state, scope, cancel, 'duplicate-return', at), /déjà annulé/)
 })
 await test('Kit subscriptions require the configured monthly terms and honor the exact price', () => {
  const { applyKitCommand, kitInstallments, kitSaleBalance, kitTariffTotal } = kitRules
  const at = '2026-11-28T08:00:00.000Z', shopId = 'demo-gombe'
  const scope = { role: 'admin', actorId: 'admin', actorName: 'Administrateur', shopIds: [shopId], activeShopIds: [shopId] }
  const before = initialKits(true)
  const kit = before.kits.find(item => item.id === tvKitId)
  const plan = { firstPayment: 10000, months: 3 }
  const schedule = kitInstallments(25003, plan, 2)
  assert.deepEqual(schedule, { firstPayment: 20000, months: 3, monthly: 10002, lastPayment: 10002 })
  const uneven = kitInstallments(25004, plan)
  assert.equal(uneven.firstPayment + uneven.monthly * (uneven.months - 1) + uneven.lastPayment, 25004)
  assert.equal(uneven.lastPayment, 5002)
  assert.equal(kitInstallments(25004, { firstPayment: 25004, months: 3 }), undefined)
  const tariff = { firstPayment: 30500, months: 18 }
  const total = kitTariffTotal(tariff, 2501)
  assert.equal(total, 75518)
  assert.deepEqual(kitInstallments(total, tariff), { ...tariff, monthly: 2501, lastPayment: 2501 })
  assert.equal(kitTariffTotal(tariff, 0), undefined)
  assert.equal(kitTariffTotal(tariff, Number.MAX_SAFE_INTEGER), undefined)
  assert.throws(() => applyKitCommand(before, scope, {
    kind: 'offer', kit: { ...kit, paymentPlan: { firstPayment: 75500, months: 3 } }, expected: kit,
  }, 'invalid-plan', at), /premier versement inférieur/)
  const payment = { amount: 30500, method: 'Mobile Money', reference: '' }
  const sale = { kind: 'sale', shopId, kitId: tvKitId, unitPrice: 75500, quantity: 1, customer: 'Client test', phone: '', payment }
  assert.throws(() => applyKitCommand(before, scope, sale, 'underpayment', at), /échéancier mensuel est requis/)
  assert.throws(() => applyKitCommand(before, scope, { ...sale, payment: { ...payment, amount: 75500 } }, 'one-time-payment', at), /échéancier mensuel est requis/)
  const legacyOfferState = { ...before, kits: before.kits.map(item => item.id === tvKitId ? { ...item, paymentPlan: null } : item) }
  assert.throws(() => applyKitCommand(legacyOfferState, scope, { ...sale, paymentPlan: kit.paymentPlan }, 'legacy-offer', at), /échéancier mensuel est requis/)
  assert.throws(() => applyKitCommand(before, scope, { ...sale, paymentPlan: { ...kit.paymentPlan, months: 12 } }, 'stale', at), /ont changé/)
  assert.throws(() => applyKitCommand(before, scope, { ...sale, paymentPlan: kit.paymentPlan, payment: { ...payment, amount: 100 } }, 'deposit', at), /montant prévu/)
  const zeroDeposit = { firstPayment: 0, months: 18 }
  const updated = applyKitCommand(before, scope, { kind: 'offer', kit: { ...kit, paymentPlan: zeroDeposit }, expected: kit }, 'new-plan', at)
  const after = applyKitCommand(updated, scope, { ...sale, paymentPlan: zeroDeposit, payment: { ...payment, amount: 0 } }, 'sale', at)
  assert.deepEqual(after.sales[0].payments, [])
  assert.equal(kitSaleBalance(after.sales[0]), 75500)
  const restored = applyKitCommand(after, scope, { kind: 'offer', kit, expected: updated.kits.find(item => item.id === tvKitId) }, 'restore-plan', at)
  assert.deepEqual(restored.sales[0].paymentPlan, zeroDeposit)
 })
 await test('Kit subscriptions carry partial payments forward and end when the balance is zero', () => {
  const { applyKitCommand, kitNextInstallment, kitSaleStatus } = kitRules
  const shopId = 'demo-gombe', at = '2028-01-30T23:30:00.000Z'
  const scope = { role: 'admin', actorId: 'admin', actorName: 'Administrateur', shopIds: [shopId], activeShopIds: [shopId] }
  const before = initialKits(true), kit = before.kits.find(item => item.id === tvKitId)
  const paymentPlan = { firstPayment: 10000, months: 3 }
  const payment = { amount: 10000, method: 'Espèces', reference: '' }
  const offered = applyKitCommand(before, scope, { kind: 'offer', kit: { ...kit, unitPrice: 25004, paymentPlan }, expected: kit }, 'new-tariff', at)
  let state = applyKitCommand(offered, scope, { kind: 'sale', shopId, kitId: kit.id, unitPrice: 25004, quantity: 1, customer: 'Client test', phone: '', paymentPlan, payment }, 'subscription', at)
  const pay = (amount, id) => {
   state = applyKitCommand(state, scope, { kind: 'payment', saleId: 'subscription', payment: { ...payment, amount } }, id, at)
  }
  assert.equal(kitSaleStatus(state.sales[0]), 'En cours')
  assert.deepEqual(kitNextInstallment(state.sales[0]), { number: 1, amount: 5001, date: '2028-02-29' })
  pay(1000, 'partial')
  assert.deepEqual(kitNextInstallment(state.sales[0]), { number: 1, amount: 4001, date: '2028-02-29' })
  pay(4001, 'first-month')
  assert.deepEqual(kitNextInstallment(state.sales[0]), { number: 2, amount: 5001, date: '2028-03-31' })
  pay(5001, 'second-month')
  assert.deepEqual(kitNextInstallment(state.sales[0]), { number: 3, amount: 5002, date: '2028-04-30' })
  const legacy = { ...state, sales: [{ ...state.sales[0], paymentPlan: undefined }] }
  assert.equal(kitNextInstallment(legacy.sales[0]), undefined)
  const settledLegacy = applyKitCommand(legacy, scope, { kind: 'payment', saleId: 'subscription', payment: { ...payment, amount: 5002 } }, 'legacy-settlement', at)
  assert.equal(kitSaleStatus(settledLegacy.sales[0]), 'Soldé')
  pay(5002, 'final-month')
  assert.equal(kitSaleStatus(state.sales[0]), 'Soldé')
  assert.equal(kitNextInstallment(state.sales[0]), undefined)
 })
 await test('Kit stock transfers and counted corrections respect roles, shop scope, and current balances', () => {
  const { applyKitCommand, kitStock } = kitRules
  const at = '2026-11-28T08:00:00.000Z', kitId = tvKitId, shopId = 'demo-gombe', destinationId = 'demo-limete'
  const scope = { role: 'admin', actorId: 'admin', actorName: 'Administrateur', shopIds: [shopId, destinationId], activeShopIds: [shopId, destinationId] }
  const before = initialKits(true)
  const transfer = { kind: 'stock', mode: 'transfer', kitId, shopId, destinationId, quantity: 2, note: '', expectedStock: 6 }
  assert.throws(() => applyKitCommand(before, { ...scope, role: 'sales' }, transfer, 'not-manager', at), /gérer le stock/)
  assert.throws(() => applyKitCommand(before, { ...scope, role: 'shop-admin', activeShopIds: [shopId] }, transfer, 'outside', at), /autre shop/)
  const after = applyKitCommand(before, scope, transfer, 'transfer', at)
  assert.deepEqual([kitStock(before.movements, kitId, shopId), kitStock(after.movements, kitId, shopId), kitStock(after.movements, kitId, destinationId)], [6, 4, 4])
  assert.throws(() => applyKitCommand(after, scope, { ...transfer, mode: 'correction', note: 'Comptage' }, 'stale-count', at), /stock a changé/)
  const corrected = applyKitCommand(after, scope, { ...transfer, mode: 'correction', expectedStock: 4, quantity: 0, note: 'Comptage' }, 'count', at)
  assert.equal(kitStock(corrected.movements, kitId, shopId), 0)
  assert.equal(navigation.signedInCanAccessPath('technician', '/kits'), false)
  assert.equal(navigation.signedInCanAccessPath('sales', '/kits'), true)
  assert.equal(navigation.signedInCanAccessPath('sales', '/kits/orange-tv-24'), true)
  assert.equal(navigation.signedInCanAccessPath('technician', '/kits/orange-tv-24'), false)
  assert.equal(navigation.signedInCanAccessPath('admin', '/kits/nouveau'), true)
  assert.equal(navigation.signedInCanAccessPath('shop-admin', '/kits/nouveau'), false)
  assert.equal(navigation.signedInCanAccessPath('sales', '/kits/nouveau'), false)
 })
 await test('Kit composition keeps catalogue references and rejects invalid quantities', () => {
  const { applyKitCommand, kitComponentFromText } = kitRules
  const at = '2026-11-28T08:00:00.000Z'
  const scope = { role: 'admin', actorId: 'admin', actorName: 'Administrateur', shopIds: [], activeShopIds: [] }
  assert.deepEqual(kitComponentFromText('5 lampes avec interrupteurs'), { name: 'lampes avec interrupteurs', quantity: 5 })
  assert.deepEqual(kitComponentFromText('24 W lampe'), { name: '24 W lampe', quantity: 1 })
  const contents = [{ name: 'Panneau solaire 600 W', catalogueProductName: 'Panneau solaire 600 W', quantity: 2 }]
  const kit = { id: 'test-kit', sku: 'test-kit', name: 'Kit test', unitPrice: 65000, paymentPlan: { firstPayment: 8000, months: 18 }, lowStock: 1, active: true, contents }
  const state = initialKits(false)
  assert.throws(() => applyKitCommand(state, scope, { kind: 'offer', kit: { ...kit, paymentPlan: null } }, 'no-tariff', at), /premier versement inférieur/)
  const created = applyKitCommand(state, scope, { kind: 'offer', kit }, 'offer', at)
  assert.deepEqual(created.kits[0].contents, contents)
  assert.throws(() => applyKitCommand(state, scope, { kind: 'offer', kit: { ...kit, contents: [{ ...contents[0], quantity: 1.5 }] } }, 'invalid', at), /quantité entière/)
 })
 await test('Business storage isolates organizations, and sizing drafts follow the signed-in account and shop', async () => {
  repo.enterDemo('org')
  workspace.workspaceStorage.set('business-fixture', ['Orange'])
  workspace.sizingDraftStorage.set('draft-fixture', 'Gombe draft')
  workspace.selectWorkspaceShop(repo.currentUser(), 'demo-limete')
  assert.equal(workspace.sizingDraftStorage.get('draft-fixture', null), null)
  workspace.selectWorkspaceShop(repo.currentUser(), 'demo-gombe')
  assert.equal(workspace.sizingDraftStorage.get('draft-fixture', null), 'Gombe draft')
  repo.enterDemo('sales')
  assert.equal(workspace.sizingDraftStorage.get('draft-fixture', null), null)
  assert.deepEqual(workspace.workspaceStorage.get('business-fixture', []), ['Orange'])
  await repo.signIn('admin-one@example.test', 'Encore une phrase différente 2026')
  assert.deepEqual(workspace.workspaceStorage.get('business-fixture', []), [])
  workspace.workspaceStorage.set('business-fixture', ['Itel'])
  repo.enterDemo('org')
  assert.deepEqual(workspace.workspaceStorage.get('business-fixture', []), ['Orange'])
 })
 await test('The workspace assignment adapter is the source of truth and protects open assignments', () => {
  const records = [{ id: 'MES-ACTUAL', organizationId: 'orange-demo', shopId: 'demo-gombe', kind:'commissioning', client: 'Test', subject: 'Test', status: 'À planifier', assigneeId: '', completed: false }]
  repo.connectWorkspaceWork({ read: organizationId => records.filter(record => record.organizationId === organizationId), assign: (record, user) => { record.assigneeId = user.id } })
  repo.enterDemo('shop')
  repo.assignWork('MES-ACTUAL', 'sales', 'commissioning')
  assert.equal(records[0].assigneeId, 'sales')
  assert.throws(() => repo.changeMembership('sales', []), /Réaffectez/)
  assert.throws(() => repo.assignWork('MES-ACCES-01', 'sales'), /introuvable/)
  repo.enterDemo('sales')
  assert.deepEqual(rules.visibleWork(repo.currentUser(), repo.accessDirectory('orange-demo')).map(work => work.id), ['MES-ACTUAL'])
 })
 console.log(`${checks} access and authentication checks passed`)
}
main().catch(error => { console.error(error); process.exitCode = 1 })
