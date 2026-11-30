import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Boxes, CreditCard, ShoppingCart, type LucideIcon } from 'lucide-react'
import { Button, CreationActions, CreationPage, CreationSection, CreationSummary, Drawer, Input, Select } from '../../shared/ui'
import {
  kitInstallments, kitPaymentMethods, kitSaleBalance, kitSalePaid, kitSaleReference, type Kit, type KitCommand, type KitPaymentMethod, type KitSale,
} from '../../domain/kits'
import type { IdentityShop } from '../../domain/identity-access'
import { kitMoney, toCents } from './kit-format'
import { KitInstallmentRows } from './KitPaymentTerms'

export type KitFormProps = { close: () => void; run: (command: KitCommand, id: string) => Promise<void> }
type StockLookup = (kitId: string, shopId: string) => number

export function useKitCommandForm(run: KitFormProps['run'], command: () => KitCommand, disabled = false) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const submitLock = useRef(false)
  const [id] = useState(() => crypto.randomUUID())
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (disabled || submitLock.current) return
    submitLock.current = true
    setPending(true)
    setError('')
    try { await run(command(), id) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible. Réessayez.') }
    finally { submitLock.current = false; setPending(false) }
  }
  return { submit, pending, error, isSubmitting: () => submitLock.current }
}

export function CommandForm({ title, subtitle, label, close, run, command, children, disabled = false, page }: KitFormProps & {
  title: string; subtitle?: string; label: string; command: () => KitCommand; children: ReactNode; disabled?: boolean
  page?: { section: string; icon: LucideIcon; backLabel: string; summary: ReactNode }
}) {
  const { submit, pending, error, isSubmitting } = useKitCommandForm(run, command, disabled)
  const dismiss = () => { if (!isSubmitting()) close() }
  const errorMessage = error && <p className="kitError" role="alert">{error}</p>
  const save = <Button type="submit" disabled={pending || disabled}>{pending ? 'Enregistrement…' : label}</Button>
  if (page) return <CreationPage title={title} description={subtitle} backLabel={page.backLabel} onBack={dismiss} summary={page.summary}>
    <form className="creationForm" onSubmit={submit}>
      <CreationSection title={page.section} icon={page.icon}><fieldset className="creationFields" disabled={pending}>{children}</fieldset></CreationSection>
      {errorMessage}
      <CreationActions onCancel={dismiss} disabled={pending}>{save}</CreationActions>
    </form>
  </CreationPage>
  return <Drawer title={title} subtitle={subtitle} onClose={dismiss}>
    <form className="kitForm" onSubmit={submit}>
      <fieldset disabled={pending}>{children}</fieldset>
      {errorMessage}
      <footer className="kitFormActions">
        <Button secondary onClick={dismiss} disabled={pending}>Fermer</Button>
        {save}
      </footer>
    </form>
  </Drawer>
}

function ShopSelect({ label = 'Shop', shops, value, onChange }: {
  label?: string; shops: IdentityShop[]; value: string; onChange: (value: string) => void
}) {
  return <label>{label}<Select aria-label={label} required value={value} onChange={event => onChange(event.target.value)}>
    <option value="">Sélectionnez un shop</option>
    {shops.map(shop => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
  </Select></label>
}

function KitSelect({ kits, value, onChange }: { kits: Kit[]; value: string; onChange: (value: string) => void }) {
  return <label>Kit<Select aria-label="Kit" required value={value} onChange={event => onChange(event.target.value)}>
    <option value="">Sélectionnez un kit</option>
    {kits.map(kit => <option key={kit.id} value={kit.id}>{kit.name} · {kit.sku}</option>)}
  </Select></label>
}

function useKitPayment() {
  const [method, setMethod] = useState<KitPaymentMethod>('Espèces')
  const [reference, setReference] = useState('')
  return { method, reference, setMethod, setReference }
}

function PaymentFields({ payment }: { payment: ReturnType<typeof useKitPayment> }) {
  return <div className="kitFormPair">
    <label>Mode de paiement<Select aria-label="Mode de paiement" value={payment.method} onChange={event => payment.setMethod(event.target.value as KitPaymentMethod)}>
      {kitPaymentMethods.map(method => <option key={method}>{method}</option>)}
    </Select></label>
    <label>Référence du paiement <small>(facultatif)</small><Input value={payment.reference} maxLength={100} onChange={event => payment.setReference(event.target.value)} /></label>
  </div>
}

export function KitStockForm({ kits, shops, initialKit, initialShop, stock, ...form }: KitFormProps & {
  kits: Kit[]; shops: IdentityShop[]; initialKit?: string; initialShop?: string; stock: StockLookup
}) {
  const [kitId, setKit] = useState(initialKit || kits[0]?.id || '')
  const [shopId, setShop] = useState(initialShop || shops[0]?.id || '')
  const [destinationId, setDestination] = useState('')
  const [mode, setMode] = useState<'receipt' | 'correction' | 'transfer'>('receipt')
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const available = stock(kitId, shopId)
  const [expectedStock, setExpectedStock] = useState(available)
  return <CommandForm {...form} title="Enregistrer un mouvement" label="Enregistrer le mouvement"
    page={{ section: 'Détails du mouvement', icon: Boxes, backLabel: 'Retour à l’inventaire', summary:
      <CreationSummary title="Résumé du stock" icon={Boxes} items={[
        { label: 'Kit', value: kits.find(kit => kit.id === kitId)?.name || '—' },
        { label: 'Shop', value: shops.find(shop => shop.id === shopId)?.name || '—' },
      ]} /> }}
    command={() => ({ kind: 'stock', kitId, shopId, mode, quantity: Number(quantity), note, destinationId, expectedStock })}>
    <label>Type de mouvement<Select aria-label="Type de mouvement" value={mode} onChange={event => { setMode(event.target.value as typeof mode); setExpectedStock(available); setQuantity('') }}>
      <option value="receipt">Réception de stock</option>
      <option value="correction">Correction après comptage</option>
      {shops.length > 1 && <option value="transfer">Transfert entre shops</option>}
    </Select></label>
    <KitSelect kits={kits} value={kitId} onChange={value => { setKit(value); setExpectedStock(stock(value, shopId)); setQuantity('') }} />
    <ShopSelect label={mode === 'transfer' ? 'Shop de départ' : 'Shop'} shops={shops} value={shopId} onChange={value => { setShop(value); setDestination(''); setExpectedStock(stock(kitId, value)); setQuantity('') }} />
    {mode === 'transfer' && <ShopSelect label="Shop de destination" shops={shops.filter(shop => shop.id !== shopId)} value={destinationId} onChange={setDestination} />}
    <p className="kitFormNote">Stock disponible <strong>{available} kits</strong></p>
    <label>{mode === 'correction' ? 'Quantité comptée' : 'Quantité'}<Input type="number" required min={mode === 'correction' ? 0 : 1} max={mode === 'transfer' ? available : undefined} step={1} value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
    <label>{mode === 'correction' ? 'Motif de la correction' : 'Note (facultatif)'}<textarea required={mode === 'correction'} rows={3} maxLength={240} value={note} onChange={event => setNote(event.target.value)} /></label>
  </CommandForm>
}

export function KitSaleForm({ kits, shops, initialKit, initialShop, stock, ...form }: KitFormProps & {
  kits: Kit[]; shops: IdentityShop[]; initialKit?: string; initialShop?: string; stock: StockLookup
}) {
  const [kitId, setKit] = useState(initialKit || kits.find(kit => shops.some(shop => stock(kit.id, shop.id) > 0))?.id || kits[0]?.id || '')
  const firstShop = (id: string) => shops.find(shop => stock(id, shop.id) > 0)?.id || shops[0]?.id || ''
  const [shopId, setShop] = useState(initialShop || firstShop(kitId))
  const [quantity, setQuantity] = useState('1')
  const [customer, setCustomer] = useState('')
  const [phone, setPhone] = useState('')
  const [partial, setPartial] = useState(false)
  const [deposit, setDeposit] = useState('')
  const payment = useKitPayment()
  const kit = kits.find(kit => kit.id === kitId)
  const unitPrice = kit?.unitPrice || 0
  const available = stock(kitId, shopId)
  const total = unitPrice * Number(quantity)
  const canPayPartially = Boolean(kit) && kit?.paymentPlan !== null
  const plan = partial ? kit?.paymentPlan : undefined
  const schedule = plan ? kitInstallments(unitPrice, plan, Number(quantity)) : undefined
  const amount = plan ? schedule?.firstPayment ?? NaN : partial ? toCents(deposit) : total
  return <CommandForm {...form} title="Enregistrer une vente" subtitle="Saisissez le paiement reçu et le shop qui remet le kit au client." label="Confirmer la vente"
    page={{ section: 'Kit, client et paiement', icon: ShoppingCart, backLabel: 'Retour aux kits', summary:
      <CreationSummary title="Résumé de la vente" icon={ShoppingCart} items={[
        { label: 'Référence du kit', value: kit?.sku || '—' }, { label: 'Prix unitaire', value: kit ? kitMoney(unitPrice) : '—' },
      ]} /> }}
    disabled={!kit || !shopId || !available || (partial && !canPayPartially)}
    command={() => ({ kind: 'sale', kitId, shopId, customer, phone, quantity: Number(quantity), unitPrice,
      paymentPlan: plan ?? undefined, payment: { amount, method: payment.method, reference: payment.reference } })}>
    <KitSelect kits={kits} value={kitId} onChange={value => {
      setKit(value); setPartial(false); setDeposit('')
      if (!stock(value, shopId)) setShop(firstShop(value))
    }} />
    <ShopSelect shops={shops} value={shopId} onChange={setShop} />
    <p className="kitFormNote">Stock disponible <strong>{available} kits</strong></p>
    <label>Quantité<Input type="number" required min={1} step={1} max={available} value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
    <div className="kitFormPair">
      <label>Nom du client<Input required maxLength={120} value={customer} onChange={event => setCustomer(event.target.value)} /></label>
      <label>Téléphone <small>(facultatif)</small><Input type="tel" maxLength={30} value={phone} onChange={event => setPhone(event.target.value)} /></label>
    </div>
    <label>Règlement<Select aria-label="Règlement" value={partial ? 'partial' : 'full'} onChange={event => setPartial(event.target.value === 'partial')}>
      <option value="full">Paiement intégral</option>
      {(canPayPartially || partial) && <option value="partial" disabled={!canPayPartially}>{kit?.paymentPlan ? 'Échéancier mensuel' : 'Acompte et versements'}</option>}
    </Select></label>
    {schedule && <dl className="kitTermsFacts"><KitInstallmentRows schedule={schedule} /></dl>}
    {partial && canPayPartially && !plan && <label>Acompte reçu (USD)<Input required inputMode="decimal" value={deposit} onChange={event => setDeposit(event.target.value)} /></label>}
    {partial && !canPayPartially && <p role="alert" className="kitError">Choisissez le paiement intégral pour ce kit.</p>}
    {schedule?.firstPayment !== 0 && <PaymentFields payment={payment} />}
    <p className="kitFormNote">Total de la vente <strong>{kitMoney(total)}</strong></p>
  </CommandForm>
}

export function KitPaymentForm({ sale, ...form }: KitFormProps & { sale: KitSale }) {
  const balance = kitSaleBalance(sale)
  const schedule = sale.paymentPlan ? kitInstallments(sale.unitPrice, sale.paymentPlan, sale.quantity) : undefined
  const suggested = schedule ? (balance <= schedule.lastPayment ? balance : schedule.monthly) : undefined
  const [amount, setAmount] = useState(suggested === undefined ? '' : (suggested / 100).toFixed(2))
  const payment = useKitPayment()
  return <CommandForm {...form} title="Enregistrer un versement" subtitle={kitSaleReference(sale.id)} label="Enregistrer le versement"
    page={{ section: 'Paiement reçu', icon: CreditCard, backLabel: 'Retour à la vente', summary:
      <CreationSummary title="Résumé de la vente" icon={CreditCard} items={[
        { label: 'Client', value: sale.customer }, { label: 'Kit', value: sale.kitName },
      ]} /> }}
    command={() => ({ kind: 'payment', saleId: sale.id, payment: { amount: toCents(amount), method: payment.method, reference: payment.reference } })}>
    <p className="kitFormNote">Solde à régler <strong>{kitMoney(balance)}</strong></p>
    <label>Montant reçu (USD)<Input required inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} /></label>
    <PaymentFields payment={payment} />
  </CommandForm>
}

export function KitCancellationForm({ sale, ...form }: KitFormProps & { sale: KitSale }) {
  const [reason, setReason] = useState('')
  const [returned, setReturned] = useState(false)
  return <CommandForm {...form} title="Annuler la vente" subtitle={kitSaleReference(sale.id)} label="Annuler et remettre en stock"
    command={() => ({ kind: 'cancel', saleId: sale.id, reason })}>
    <p className="kitFormNote">Montant déjà enregistré <strong>{kitMoney(kitSalePaid(sale))}</strong></p>
    <p>Tout remboursement se fait auprès du client, en dehors de Djúa.</p>
    <label>Motif de l’annulation<textarea required rows={3} maxLength={240} value={reason} onChange={event => setReason(event.target.value)} /></label>
    <label className="kitFormCheck"><Input required type="checkbox" checked={returned} onChange={event => setReturned(event.target.checked)} />Les kits sont disponibles pour la remise en stock.</label>
  </CommandForm>
}
