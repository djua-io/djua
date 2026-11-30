import { useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CreditCard, FileText, Layers, Package, Plus, Save, Trash2, type LucideIcon } from 'lucide-react'
import { kitInstallments, kitTariffTotal, type Kit, type KitCommand, type KitComponent } from '../../domain/kits'
import { Button, Input, Select } from '../../shared/ui'
import { useAccessSession } from '../access'
import { getCatalogueProducts } from '../catalogue'
import { CommandForm, useKitCommandForm, type KitFormProps } from './KitsForms'
import { KitInstallmentRows } from './KitPaymentTerms'
import { kitMoney, toCents } from './kit-format'
import { saveKitCommand } from './kits-repository'
import './kits.css'

function useKitOfferDraft(kit?: Kit) {
  const originalSchedule = kit?.paymentPlan ? kitInstallments(kit.unitPrice, kit.paymentPlan) : undefined
  const [id] = useState(() => kit?.id ?? crypto.randomUUID())
  const [draft, setDraft] = useState({
    name: kit?.name ?? '',
    sku: kit?.sku ?? '',
    price: kit ? (kit.unitPrice / 100).toFixed(2) : '',
    hasPaymentPlan: !kit || Boolean(kit.paymentPlan),
    firstPayment: kit?.paymentPlan ? (kit.paymentPlan.firstPayment / 100).toFixed(2) : '',
    monthly: originalSchedule ? (originalSchedule.monthly / 100).toFixed(2) : '',
    months: String(kit?.paymentPlan?.months ?? 18),
    threshold: String(kit?.lowStock ?? 3),
    contents: kit?.contents ?? [],
    active: kit?.active ?? true,
  })
  const update = (patch: Partial<typeof draft>) => setDraft(current => ({ ...current, ...patch }))
  const updateContents = (change: (parts: KitComponent[]) => KitComponent[]) => {
    setDraft(current => ({ ...current, contents: change(current.contents) }))
  }
  const paymentPlan = draft.hasPaymentPlan ? { firstPayment: toCents(draft.firstPayment), months: Number(draft.months) } : null
  const monthly = toCents(draft.monthly)
  const keepsOriginalTariff = originalSchedule && paymentPlan && paymentPlan.firstPayment === originalSchedule.firstPayment
    && paymentPlan.months === originalSchedule.months && monthly === originalSchedule.monthly
  // Preserve the final installment of existing plans that had a rounding adjustment.
  const price = paymentPlan
    ? (keepsOriginalTariff && kit ? kit.unitPrice : kitTariffTotal(paymentPlan, monthly) ?? NaN)
    : toCents(draft.price)
  const schedule = paymentPlan ? kitInstallments(price, paymentPlan) : undefined
  const command = (): KitCommand => ({
    kind: 'offer',
    kit: {
      id, name: draft.name, sku: draft.sku, unitPrice: price, paymentPlan,
      lowStock: Number(draft.threshold), contents: draft.contents, active: draft.active,
    },
    expected: kit,
  })
  return { draft, update, updateContents, command, price, schedule }
}

type KitOfferDraft = ReturnType<typeof useKitOfferDraft>

function KitInformationFields({ editor }: { editor: KitOfferDraft }) {
  const { draft, update } = editor
  return <>
    <label>Nom du kit<Input required maxLength={120} value={draft.name} onChange={event => update({ name: event.target.value })} /></label>
    <label>Référence (SKU)<Input required maxLength={32} value={draft.sku} onChange={event => update({ sku: event.target.value })} /></label>
  </>
}

function KitPaymentFields({ editor }: { editor: KitOfferDraft }) {
  const { draft, update, price, schedule } = editor
  return <div className="kitPaymentFields">
    <label className="kitFormCheck"><Input type="checkbox" checked={draft.hasPaymentPlan}
      onChange={event => update({ hasPaymentPlan: event.target.checked })} />Proposer un paiement mensuel</label>
    {draft.hasPaymentPlan ? <>
      <div className="kitFormPair">
        <label>Souscription (USD)<Input required inputMode="decimal" value={draft.firstPayment}
          onChange={event => update({ firstPayment: event.target.value })} /></label>
        <label>Réabonnement mensuel (USD)<Input required inputMode="decimal" value={draft.monthly}
          onChange={event => update({ monthly: event.target.value })} /></label>
        <label>Durée de paiement (mois)<Input required type="number" min={1} step={1} value={draft.months}
          onChange={event => update({ months: event.target.value })} /></label>
      </div>
      <p className="kitFormNote" aria-live="polite">Prix total <strong>{schedule ? kitMoney(price) : '—'}</strong></p>
      {schedule && schedule.lastPayment !== schedule.monthly && <p className="kitFormNote">Dernière mensualité <strong>{kitMoney(schedule.lastPayment)}</strong></p>}
    </> : <label>Prix de vente (USD)<Input required inputMode="decimal" value={draft.price} onChange={event => update({ price: event.target.value })} /></label>}
  </div>
}

function KitAvailabilityFields({ editor }: { editor: KitOfferDraft }) {
  const { draft, update } = editor
  return <>
    <label>Seuil d’alerte par shop<Input required type="number" min={0} step={1} value={draft.threshold}
      onChange={event => update({ threshold: event.target.value })} /></label>
    <label className="kitFormCheck"><Input type="checkbox" checked={draft.active} onChange={event => update({ active: event.target.checked })} />Disponible à la vente</label>
  </>
}

function KitComponentsFields({ editor }: { editor: KitOfferDraft }) {
  const { draft, updateContents } = editor
  const catalogue = getCatalogueProducts().filter(product => product.active)
  const changeComponent = (index: number, patch: Partial<KitComponent>) => {
    updateContents(parts => parts.map((part, position) => index === position ? { ...part, ...patch } : part))
  }
  const addProduct = (name: string) => {
    if (!name) return
    updateContents(parts => {
      const existing = parts.find(part => part.catalogueProductName === name)
      return existing
        ? parts.map(part => part === existing ? { ...part, quantity: part.quantity + 1 } : part)
        : [...parts, { name, catalogueProductName: name, quantity: 1 }]
    })
  }
  return <div className="kitComponentsEditor">
    {catalogue.length > 0 && <Select aria-label="Ajouter un produit du catalogue" value="" onChange={event => addProduct(event.target.value)}>
      <option value="">Ajouter un produit du catalogue</option>
      {catalogue.map((product, index) => <option key={product.name + ':' + index} value={product.name}>{product.name} · {product.brand}</option>)}
    </Select>}
    {draft.contents.map((part, index) => <div className="kitComponentField" key={index}>
      {part.catalogueProductName
        ? <div className="kitComponentName"><b>{part.name}</b><small>Produit du catalogue</small></div>
        : <label>{'Nom de l’élément ' + (index + 1)}<Input required maxLength={140} value={part.name} onChange={event => changeComponent(index, { name: event.target.value })} /></label>}
      <label>Quantité<Input aria-label={'Quantité de l’élément ' + (index + 1)} required type="number" min={1} step={1} value={part.quantity || ''}
        onChange={event => changeComponent(index, { quantity: Number(event.target.value) })} /></label>
      <Button secondary aria-label={'Retirer l’élément ' + (index + 1)} onClick={() => updateContents(parts => parts.filter((_, position) => index !== position))}>
        <Trash2 size={16} aria-hidden="true" />
      </Button>
    </div>)}
    <Button secondary onClick={() => updateContents(parts => [...parts, { name: '', quantity: 1 }])}>
      <Plus size={16} aria-hidden="true" />Ajouter un élément libre
    </Button>
  </div>
}

export function KitOfferForm({ kit, ...form }: KitFormProps & { kit: Kit }) {
  const editor = useKitOfferDraft(kit)
  return <CommandForm {...form} title="Modifier le kit" label="Enregistrer le kit" command={editor.command}>
    <KitInformationFields editor={editor} />
    <div className="kitOfferComposition" role="group" aria-label="Composition du kit"><h3>Composition du kit</h3><KitComponentsFields editor={editor} /></div>
    <div className="kitOfferComposition" role="group" aria-label="Modalités de paiement"><h3>Modalités de paiement</h3><KitPaymentFields editor={editor} /></div>
    <KitAvailabilityFields editor={editor} />
  </CommandForm>
}

function KitFormSection({ title, description, icon: Icon, children }: {
  title: string; description: string; icon: LucideIcon; children: ReactNode
}) {
  return <section className="productFormCard">
    <header><i><Icon size={16} aria-hidden="true" /></i><span><h2>{title}</h2><p>{description}</p></span></header>
    {children}
  </section>
}

function KitCreateForm({ actorId }: { actorId: string }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const shop = params.get('shop')
  const listPath = '/kits' + (shop ? '?' + new URLSearchParams({ shop }).toString() : '')
  const returnTab = params.get('tab')
  const cancelPath = returnTab === 'stock' || returnTab === 'sales' ? listPath + (shop ? '&' : '?') + 'tab=' + returnTab : listPath
  const editor = useKitOfferDraft()
  const { draft, price, schedule } = editor
  const units = draft.contents.reduce((sum, part) => sum + part.quantity, 0)
  const { submit, pending, error, isSubmitting } = useKitCommandForm(async (command, id) => {
    await saveKitCommand(actorId, command, id)
    navigate(listPath, { replace: true, state: { kitCreated: true } })
  }, editor.command)

  return <section className="workspacePage productCreatePage kitCreatePage">
    <header className="productCreateHead"><div><h1>Ajouter un kit</h1><p>Créez une offre à vendre et à suivre par shop.</p></div></header>
    <form onSubmit={submit}>
      <div className="productCreateLayout">
        <div className="productCreateForm">
          <fieldset disabled={pending} className="kitCreationFields">
            <KitFormSection title="Informations générales" description="Renseignez le nom et la référence du kit." icon={FileText}>
              <div className="productFields"><KitInformationFields editor={editor} /></div>
            </KitFormSection>
            <KitFormSection title="Composition du kit" description="Ajoutez les éléments du kit et indiquez leurs quantités." icon={Layers}>
              <KitComponentsFields editor={editor} />
            </KitFormSection>
            <KitFormSection title="Modalités de paiement" description="Saisissez le montant de la souscription, le réabonnement mensuel et la durée, ou choisissez un paiement intégral." icon={CreditCard}>
              <KitPaymentFields editor={editor} />
            </KitFormSection>
          </fieldset>
          {error && <p className="kitError" role="alert">{error}</p>}
          <footer className="productCreateActions productCreateFooter">
            <Button secondary disabled={pending} onClick={() => { if (!isSubmitting()) navigate(cancelPath) }}>Annuler</Button>
            <Button type="submit" disabled={pending}><Save size={16} aria-hidden="true" />{pending ? 'Enregistrement…' : 'Enregistrer le kit'}</Button>
          </footer>
        </div>
        <aside className="productCreateRail" aria-label="Résumé de la saisie">
          <section className="productPreview">
            <header><Package size={20} aria-hidden="true" /><h2>Résumé du kit</h2></header>
            <dl>
              <dt>Nom</dt><dd>{draft.name.trim() || '—'}</dd>
              <dt>Référence</dt><dd>{draft.sku.trim().toUpperCase() || '—'}</dd>
              <dt>Prix de vente</dt><dd>{Number.isFinite(price) ? kitMoney(price) : '—'}</dd>
              {schedule && <KitInstallmentRows schedule={schedule} />}
              <dt>Éléments distincts</dt><dd>{draft.contents.length}</dd>
              <dt>Unités par kit</dt><dd>{units}</dd>
            </dl>
          </section>
        </aside>
      </div>
    </form>
  </section>
}

export function KitCreatePage() {
  const { user } = useAccessSession()
  return user?.role === 'admin' ? <KitCreateForm key={user.id} actorId={user.id} /> : null
}
