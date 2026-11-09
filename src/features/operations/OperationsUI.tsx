import { useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, FileText, Paperclip, Search, X } from 'lucide-react'
import type { OperationEvidence, OperationsHistoryEntry } from '../../domain/field-operations'
import { Badge, Button, Input } from '../../shared/ui'
import { formatOperationDate } from './operations-data'
import './operations.css'

export function OperationsBadge({ text }: { text: string }) {
  const tone = ['Accepté', 'Terminée', 'Validée', 'Mise en service', 'Résolu', 'Clôturé'].includes(text) ? 'positive' : ['Critique', 'En retard'].includes(text) ? 'critical' : ['En attente', 'À qualifier', 'Haute', 'À planifier', 'Non affecté'].includes(text) ? 'warning' : ['En cours', 'Planifiée', 'Intervention planifiée', 'Affecté'].includes(text) ? 'blue' : 'neutral'
  return <Badge text={text} className={`opsBadge opsBadge--${tone}`} />
}
export function OperationsSearch({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="opsSearch"><Search size={17} aria-hidden="true" /><Input aria-label={placeholder} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} /></label>
}
export function OperationsPagination({ count, page, pageSize, onChange, noun }: { count: number; page: number; pageSize: number; onChange: (value: number) => void; noun: string }) {
  const pages = Math.max(1, Math.ceil(count / pageSize))
  return <div className="opsPagination"><span>{count ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, count)} sur ${count} ${noun}` : `Aucun ${noun}`}</span><nav aria-label="Pagination"><Button secondary aria-label="Page précédente" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={16} /></Button><span>{page} / {pages}</span><Button secondary aria-label="Page suivante" disabled={page >= pages} onClick={() => onChange(page + 1)}><ChevronRight size={16} /></Button></nav></div>
}
export function OperationsSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="opsFormSection"><h3>{title}</h3>{children}</section>
}
export function OperationsHistory({ entries }: { entries: OperationsHistoryEntry[] }) {
  return <OperationsSection title="Historique"><ol className="opsHistory">{[...entries].reverse().map((entry, index) => <li key={index}><span /><div><b>{entry.action}</b><small>{entry.author} · {formatOperationDate(entry.at)} à {new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(entry.at))}</small></div></li>)}</ol></OperationsSection>
}
export function OperationsEvidence({ value, onChange, readOnly = false }: { value: OperationEvidence[]; onChange: (evidence: OperationEvidence[]) => void; readOnly?: boolean }) {
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  return <div className="opsEvidence">
    {value.map(file => <div key={file.id}><FileText size={16} /><a href={file.dataUrl} download={file.name}>{file.name}</a>{!readOnly && <button type="button" aria-label={'Retirer ' + file.name} onClick={() => onChange(value.filter(item => item.id !== file.id))}><X size={14} /></button>}</div>)}
    {!readOnly && <><Input ref={fileInput} type="file" accept="image/*,application/pdf" aria-label="Ajouter un justificatif" onChange={event => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      if (file.size > 512 * 1024 || value.length >= 3) { setError('Ajoutez au maximum 3 fichiers de 512 Ko chacun.'); return }
      if (!file.type.startsWith('image/') && file.type !== 'application/pdf') { setError('Choisissez une image ou un PDF.'); return }
      const reader = new FileReader()
      reader.onload = () => { onChange([...value, { id: crypto.randomUUID(), name: file.name, dataUrl: String(reader.result) }]); setError('') }
      reader.onerror = () => setError('Le fichier n’a pas pu être lu.')
      reader.readAsDataURL(file)
    }} /><Button secondary onClick={() => fileInput.current?.click()}><Paperclip size={15} />Ajouter un justificatif</Button><small>Image ou PDF · 512 Ko maximum · 3 fichiers</small></>}
    {readOnly && value.length === 0 && <small>Aucun justificatif joint.</small>}
    {error && <p role="alert" className="opsError">{error}</p>}
  </div>
}
