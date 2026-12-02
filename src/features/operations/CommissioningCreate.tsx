import { useRef, useState, type ReactNode } from 'react'
import { ClipboardCheck, FileText, Package, Plus } from 'lucide-react'
import { kitSaleReference, type KitSale } from '../../domain/kits'
import { commissioningScheduleError, type CommissioningPlanning } from '../../domain/commissioning'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { Button, CreationActions, CreationPage, CreationSection, CreationSummary, Input, PhoneLink, Select } from '../../shared/ui'
import { quoteShop } from '../quotes/data'
import { readCommissioningSettings, readWorkspaceSettings } from '../settings/data'
import { formatOperationDate } from './operations-data'
import { OperationsBadge } from './OperationsUI'
import { CommissioningTeamFields, CommissioningTeamSummary } from './CommissioningTeamFields'

export type CommissioningSource = { quote: QuoteDirectoryEntry } | { sale: KitSale; address: string; zone: string }

export function CommissioningCreate({ quote, sales, kitError, today, canAssign, onClose, onCreate }: {
  quote?: QuoteDirectoryEntry; sales?: KitSale[]; kitError?: string; today: string; canAssign: boolean; onClose: () => void
  onCreate: (source: CommissioningSource, planning: CommissioningPlanning) => Promise<void>
}) {
  const [saleId, setSaleId] = useState('')
  const [address, setAddress] = useState('')
  const [zone, setZone] = useState('')
  const [planning, setPlanning] = useState<CommissioningPlanning>({ installerIds: [], scheduledDate: '', timeSlot: '' })
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const availableSales = sales?.filter(item => !item.cancellation)
  const sale = availableSales?.find(item => item.id === saleId)
  const source = quote ? { quote } : sale ? { sale, address, zone } : undefined
  const policy = readWorkspaceSettings()
  const shopId = quote ? quoteShop(quote) : sale?.shopId
  const commissioning = readCommissioningSettings(policy.commissioning)(shopId)
  const shopName = policy.directory.shops.find(shop => shop.id === shopId)?.name
  const client = quote || sale
  function update(patch: Partial<CommissioningPlanning>) {
    setPlanning(current => ({ ...current, ...patch }))
    setError('')
  }
  const back = () => { if (!submitting.current) onClose() }

  let sourceFields: ReactNode
  if (quote) {
    sourceFields = <div className="opsContextCard"><b>{quote.id} · {quote.client}</b><span>{quote.address}</span><PhoneLink phone={quote.phone} /><OperationsBadge text="Accepté" /></div>
  } else if (availableSales?.length) {
    sourceFields = <div className="creationFields">
      <label>Abonnement<Select required value={saleId} onChange={event => { setSaleId(event.target.value); update({ installerIds: [], timeSlot: '' }) }}>
        <option value="">Sélectionnez un abonnement</option>
        {availableSales.map(item => <option key={item.id} value={item.id}>{kitSaleReference(item.id)} · {item.customer} · {item.kitName}</option>)}
      </Select></label>
      {sale && <><div className="opsContextCard"><b>{sale.quantity} × {sale.kitName}</b><span>{sale.sku}{shopName && ` · ${shopName}`}</span>{sale.phone && <PhoneLink phone={sale.phone} />}</div>
        <label>Commune d’installation<Input required maxLength={100} value={zone} onChange={event => setZone(event.target.value)} /></label>
        <label>Adresse d’installation<Input required maxLength={240} value={address} onChange={event => setAddress(event.target.value)} /></label></>}
    </div>
  } else if (kitError) sourceFields = <p role="alert">{kitError}</p>
  else if (!availableSales) sourceFields = <p role="status">Chargement des abonnements…</p>
  else sourceFields = <p role="status">Aucun abonnement aux kits disponible dans votre périmètre.</p>

  return <CreationPage title={quote ? 'Créer le dossier de mise en service' : 'Nouvelle mise en service de kit'}
    description={quote ? 'Depuis le devis accepté ' + quote.id : 'Sélectionnez un abonnement et renseignez le site d’installation.'}
    backLabel="Retour aux mises en service" onBack={back}
    summary={<CreationSummary title="Résumé du dossier" icon={ClipboardCheck} items={[
      { label: 'Client', value: client ? ('client' in client ? client.client : client.customer) : '—' },
      { label: 'Installateurs', value: <CommissioningTeamSummary ids={planning.installerIds} /> },
      { label: 'Date prévue', value: planning.scheduledDate ? formatOperationDate(planning.scheduledDate) : 'À définir' },
      { label: 'Créneau', value: planning.timeSlot || 'À définir' },
    ]} />}>
    <form className="creationForm" onSubmit={async event => {
      event.preventDefault()
      if (!source || submitting.current) return
      const issue = commissioningScheduleError(planning, today, commissioning, false)
      setError(issue || '')
      if (issue) return
      submitting.current = true
      setBusy(true)
      try { await onCreate(source, planning) }
      catch (cause) { setError(cause instanceof Error ? cause.message : 'Le dossier n’a pas pu être créé.') }
      finally { submitting.current = false; setBusy(false) }
    }}>
      <CreationSection title={quote ? 'Devis accepté' : 'Abonnement au kit'} icon={quote ? FileText : Package}><fieldset className="commissionCreateFields" disabled={busy}>{sourceFields}</fieldset></CreationSection>
      {source && <CreationSection title="Première affectation" icon={ClipboardCheck}>
        <fieldset disabled={busy} className="commissionCreateFields creationFields">
          <p className="opsHint">Indiquez l’équipe, la date et le créneau pour planifier dès la création. Vous pouvez aussi compléter le rendez-vous plus tard.</p>
          {canAssign && <CommissioningTeamFields key={shopId} shopId={shopId} selected={planning.installerIds} disabled={busy} onChange={installerIds => update({ installerIds })} />}
          <label>Date d’installation<Input type="date" min={today} value={planning.scheduledDate} onInput={event => update({ scheduledDate: event.currentTarget.value })} /></label>
          <label>Créneau<Select value={planning.timeSlot} onChange={event => update({ timeSlot: event.target.value })}>
            <option value="">À définir</option>{commissioning.slots.map(slot => <option key={slot}>{slot}</option>)}
          </Select></label>
        </fieldset>
      </CreationSection>}
      {error && <p className="opsError" role="alert">{error}</p>}
      <CreationActions onCancel={back} disabled={busy}><Button type="submit" disabled={!source || busy}><Plus size={16} />{busy ? 'Création…' : 'Créer le dossier'}</Button></CreationActions>
    </form>
  </CreationPage>
}
