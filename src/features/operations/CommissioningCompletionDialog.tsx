import { useState } from 'react'
import { Check } from 'lucide-react'
import { Button, Drawer, Input } from '../../shared/ui'
import type { CommissioningRecord } from '../../domain/commissioning'

/** Explicit completion confirmation opened from the dossier detail view. */
export function CommissioningCompletionDialog({ record, onClose, onConfirm }: {
  record: CommissioningRecord; onClose: () => void; onConfirm: () => string | undefined
}) {
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState('')
  return <Drawer title="Marquer comme terminée" subtitle={`${record.installationId} · ${record.client}`} onClose={onClose}>
    <div className="opsDrawerBody commissionCompletionBody">
      <p>Confirmez que les travaux sont terminés et que le système est opérationnel. Le dossier sera conservé en lecture seule et l’installation apparaîtra dans le parc solaire.</p>
      <label className="opsCheck"><Input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} /><span>Je confirme que l’installation est terminée et opérationnelle.</span></label>
      {error && <p className="opsError" role="alert">{error}</p>}
    </div>
    <div className="opsDrawerFooter"><Button secondary type="button" onClick={onClose}>Annuler</Button><Button type="button" disabled={!confirmed} onClick={() => { const issue = onConfirm(); if (issue) setError(issue); else onClose() }}><Check size={17} />Confirmer la fin</Button></div>
  </Drawer>
}
