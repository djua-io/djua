import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'

const {chromium}=await import(process.env.DJUA_PLAYWRIGHT_MODULE || 'playwright')
const browser=await chromium.launch({
  headless:true,
  ...(process.env.DJUA_CHROME && {executablePath:process.env.DJUA_CHROME}),
})
const base=new URL(process.env.DJUA_TEST_FRONTEND || 'http://127.0.0.1:15174/djua/')
const inbox=process.env.DJUA_TEST_INBOX || 'http://127.0.0.1:9401/inbox'
const testMail=new URL(inbox)
if (!['localhost','127.0.0.1'].includes(testMail.hostname)) throw Error('Use the local capture service for this synthetic test.')
const suffix=randomUUID().slice(0,8)
const password='Acceptance-'+randomUUID()
const tomorrow=new Date(Date.now()+86400000).toISOString().slice(0,10)
const email=role=>role+'-'+suffix+'@example.test'
const page=await browser.newPage()
page.setDefaultTimeout(12000)
const runtimeErrors=[]
const failedRequests=[]
page.on('pageerror',error=>runtimeErrors.push(error.message))
page.on('response',response=>{
  const path=new URL(response.url()).pathname
  if(path.startsWith('/api/') && !response.ok()) failedRequests.push(response.status()+' '+path)
})

const url=path=>new URL(path.replace(/^\//,''),base).href
const click=(label,scope=page)=>scope.getByRole('button',{name:label,exact:true}).click()
const heading=label=>page.getByRole('heading',{name:label,exact:true}).first().waitFor()
const fill=(field,value,scope=page)=>scope.locator('[name="'+field+'"]').fill(value)
const choose=(field,value,scope=page)=>scope.locator('select[name="'+field+'"]').selectOption(value)

async function login(address, path, secret=password) {
  await page.goto(url(path))
  await fill('email',address)
  await fill('password',secret)
  await click('Se connecter')
  await page.waitForURL(url(path))
}

async function emailLink(address, path) {
  for (let attempt=0;attempt<45;attempt++) {
    const response=await fetch(inbox,{headers:{Authorization:'Bearer '+process.env.DJUA_MAIL_API_KEY}})
    assert.equal(response.status,200)
    const found=(await response.json()).find(message=>message.to.includes(address)&&message.text.includes(path+'#'))
    if(found) {
      const link=new URL(found.text.trim().split('\n').at(-1))
      assert.equal(link.origin,base.origin)
      assert.ok(link.pathname.endsWith(path))
      return link.href
    }
    await wait(1000)
  }
  throw Error('Missing captured email for '+address)
}

async function activate(role) {
  await page.goto(await emailLink(email(role),'/invitation'))
  await heading('Activer votre compte')
  await fill('password',password)
  await fill('confirm',password)
  await click('Activer mon compte')
  await page.getByText('Votre compte est prêt.',{exact:false}).waitFor()
}

async function invite(role,kind) {
  const form=page.locator('section').filter({has:page.getByRole('heading',{name:'Inviter un membre',exact:true})})
  await fill('name',role+' '+suffix,form)
  await fill('email',email(role),form)
  await form.getByLabel('Rôle').selectOption(kind)
  if(kind==='TECHNICIAN') {
    await fill('zones','Gombe',form)
    await form.locator('[name="skill"][value="installation"]').check()
  }
  await click('Envoyer l’invitation',form)
  await page.getByRole('status').filter({hasText:email(role)}).waitFor()
  await page.getByRole('row').filter({hasText:email(role)}).waitFor()
}

try {
  await login(process.env.DJUA_PLATFORM_EMAIL,'/organisations',process.env.DJUA_PLATFORM_PASSWORD)
  await fill('name','Organisation '+suffix)
  await fill('adminName','Administrateur '+suffix)
  await fill('adminEmail',email('admin'))
  await click('Créer et inviter')
  await page.getByText('Organisation '+suffix,{exact:true}).waitFor()
  await activate('admin')
  await login(email('admin'),'/parametres')
  await fill('address','Adresse siège de test')
  await click('Enregistrer l’organisation')
  const policy=page.locator('section').filter({has:page.getByRole('heading',{name:'Conditions des nouveaux devis',exact:true})})
  await fill('months','12',policy)
  await click('Publier les conditions',policy)

  await page.getByRole('link',{name:'Catalogue',exact:true}).click()
  await page.getByText('Ajouter un produit',{exact:true}).click()
  const product=page.locator('details').filter({hasText:'Ajouter un produit'})
  for (const [kind,name,dimension,spec] of [
    ['PANEL','Panneau','power','400'],['BATTERY','Batterie','capacity','2200'],['INVERTER','Onduleur','power','950'],
  ]) {
    await fill('sku',kind+'-'+suffix,product)
    await fill('name',name,product)
    await product.getByLabel('Catégorie').selectOption(kind)
    await fill(dimension,spec,product)
    await fill('price','100',product)
    await click('Créer le produit',product)
    await page.getByText(new RegExp(kind+'-'+suffix,'i')).first().waitFor()
  }
  await click('Ajouter un kit solaire')
  const kitForm=page.locator('form').filter({has:page.getByRole('button',{name:'Enregistrer le kit',exact:true})})
  await fill('name','Kit '+suffix,kitForm)
  await click('Ajouter un composant',kitForm)
  await click('Ajouter un composant',kitForm)
  for(const [index,name] of ['Panneau','Batterie','Onduleur'].entries()) {
    await kitForm.locator('select').nth(index).selectOption({label:name})
  }
  await click('Enregistrer le kit',kitForm)
  await page.getByText(new RegExp('Kit '+suffix)).first().waitFor()

  await page.getByRole('link',{name:'Shops et équipe'}).click()
  const shopForm=page.locator('form').filter({has:page.getByRole('button',{name:'Créer le shop',exact:true})})
  await fill('name','Shop '+suffix,shopForm)
  await fill('city','Kinshasa',shopForm)
  await fill('province','Kinshasa',shopForm)
  await click('Créer le shop',shopForm)
  await invite('manager','SHOP_MANAGER')
  await activate('manager')
  await login(email('manager'),'/shops')
  await page.getByText('Shop '+suffix+' · Kinshasa',{exact:true}).click()
  await fill('hours','09:00–17:00')
  await Promise.all([
    page.waitForResponse(r=>r.request().method()==='GET' && new URL(r.url()).pathname==='/api/v1/shops' && r.ok()),
    click('Enregistrer la fiche'),
  ])
  await invite('sales','SALES')
  await invite('tech','TECHNICIAN')
  await activate('sales')
  await activate('tech')

  await login(email('manager'),'/kits')
  await page.getByText(new RegExp('Kit '+suffix+' .*Stock 0')).click()
  await fill('qty','2')
  await click('Enregistrer le mouvement')
  await page.getByText(/Stock 2/).waitFor()
  await login(email('sales'),'/clients')
  await fill('first','Client')
  await fill('last',suffix)
  await fill('email',email('customer'))
  await fill('address','Adresse synthétique')
  await fill('zone','Gombe')
  await click('Créer le client')
  await page.locator('input[name$="name"]').fill('LED')
  await page.locator('input[name$="watts"]').fill('10')
  await page.locator('input[name$="hours"]').fill('5')
  await click('Calculer le besoin')
  await fill('date',tomorrow)
  await choose('paymentMode','MONTHLY')
  await click('Créer le devis')
  await click('Finalisé')
  await click('Envoyer le devis par e-mail')

  const acceptanceLink=await emailLink(email('customer'),'/devis-client')
  const customer=await browser.newPage()
  await customer.goto(acceptanceLink)
  await customer.getByRole('heading',{name:'Orange Énergie',exact:true}).waitFor()
  await customer.locator('[name="confirm"]').check()
  await customer.getByRole('button',{name:'Accepter le devis',exact:true}).click()
  await customer.getByRole('status').filter({hasText:'Votre acceptation est enregistrée'}).waitFor()
  await customer.close()

  await page.getByRole('link',{name:'Ventes de kits'}).click()
  await page.getByText(/Stock 2/).click()
  await page.locator('[name="customerId"]').selectOption({label:'Client '+suffix})
  await click('Enregistrer la vente')
  const salesSection=page.locator('section').filter({has:page.getByRole('heading',{name:'Ventes du shop',exact:true})})
  const sale=salesSection.locator('details').filter({hasText:'Client '+suffix})
  await sale.locator('summary').click()
  await sale.getByRole('link',{name:'Voir la mise en service'}).waitFor()
  await fill('amount','300',sale)
  await choose('method','CASH',sale)
  await Promise.all([
    page.waitForResponse(r=>r.request().method()==='GET' && r.url().includes('/kit-trade/sales') && r.ok()),
    click('Encaisser',sale),
  ])

  await login(email('manager'),'/mise-en-service')
  const workRows=page.getByRole('row').filter({hasText:'Client '+suffix})
  await workRows.nth(1).waitFor()
  const dossiers=await workRows.getByRole('link').evaluateAll(links=>links.map(link=>new URL(link.href).search))
  assert.equal(dossiers.length,2)
  for(const query of dossiers) {
    await page.getByRole('link',{name:'Mise en service',exact:true}).click()
    await page.locator('a[href$="'+query+'"]').click()
    await page.locator('select[name="tech"]').selectOption({label:'tech '+suffix})
    await fill('date',tomorrow)
    await fill('slot','09:00–12:00')
    await click('Enregistrer le rendez-vous')
    await page.getByText('Planifiée',{exact:true}).waitFor()
  }
  await login(email('tech'),'/mise-en-service')
  for(const query of dossiers) {
    await page.getByRole('link',{name:'Mise en service',exact:true}).click()
    await page.locator('a[href$="'+query+'"]').click()
    await fill('lat','-4.325')
    await fill('lng','15.322')
    for(const box of await page.getByRole('checkbox').all()) await box.check()
    await click('Terminer la mise en service')
    await page.getByText('Terminée',{exact:true}).waitFor()
    await page.getByRole('link',{name:'Ouvrir l’installation'}).click()
    await page.getByText('Active',{exact:true}).waitFor()
    await page.getByText('Aucune donnée',{exact:true}).waitFor()
  }
  assert.deepEqual(runtimeErrors,[])
  console.info('PASS: complete browser acceptance flow via captured emails and two active installations.')
} catch(error) {
  console.error('Browser path:',new URL(page.url()).pathname,'messages:',await page.getByRole('alert').allTextContents(),failedRequests)
  throw error
} finally {
  await browser.close()
}
