import { useState } from 'react'
import { clientContactPlanError, contactChannels, type ContactChannel, type ClientContactPlan } from '../../domain/client-contact'
import { SchedulePanel, scheduleDateOffset } from '../../shared/ui'
import { readClientContactPlan, saveClientContactPlan } from './contact-repository'
import { ClientContactBlock } from './ClientContactBlock'

export function ClientContactPlanner({ entityId, client, onPlanned, title = 'Planifier un contact', contextTitle = 'Contact client' }: { entityId: string; client: { name: string; phone: string; email?: string }; onPlanned?: (plan: ClientContactPlan) => void; title?: string; contextTitle?: string }) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kinshasa' }).format(new Date())
  const [saved, setSaved] = useState(() => readClientContactPlan(entityId))
  const [date, setDate] = useState(saved?.date || scheduleDateOffset(today, 3))
  const [channel, setChannel] = useState<ContactChannel>(saved?.channel || 'WhatsApp')
  const [note, setNote] = useState(saved?.note || '')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const plan = () => {
    const next = { date, channel, note: note.trim(), createdAt: new Date().toISOString() }
    const issue = clientContactPlanError(next, today)
    if (issue) { setError(issue); return }
    if (channel === 'E-mail' && !client.email) { setError('Renseignez l’adresse e-mail du client avant de planifier ce contact.'); return }
    try { saveClientContactPlan(entityId, next); setSaved(next); setError(''); setNotice('Contact planifié. Aucun message n’est envoyé automatiquement.'); onPlanned?.(next) }
    catch { setError('Le contact n’a pas pu être enregistré. Réessayez.'); setNotice('') }
  }
  const formattedDate = saved ? new Date(saved.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
  return <SchedulePanel title={title} prompt={'Quand souhaitez-vous contacter ' + client.name + ' ?'} today={today} date={date} onDateChange={value => { setDate(value); setNotice(''); setError('') }} note={note} onNoteChange={value => { setNote(value); setNotice('') }} onSubmit={plan} error={error} context={<>
    <ClientContactBlock client={client} title={contextTitle}>
    <div className="scheduleCallout">{saved ? <><b>Prochain contact · {formattedDate}</b><p>{saved.channel}{saved.note && ' · ' + saved.note}</p></> : <p>Choisissez une date et un canal pour organiser le prochain échange avec le client.</p>}</div>
    {notice && <p className="scheduleNotice" role="status">{notice}</p>}
    </ClientContactBlock>
  </>}><fieldset className="scheduleChannels"><legend>Canal</legend>{contactChannels.map(option => <label key={option}><input type="radio" disabled={option === 'E-mail' && !client.email} name={'contact-channel-' + entityId} checked={channel === option} onChange={() => { setChannel(option); setNotice(''); setError('') }} />{option}</label>)}</fieldset></SchedulePanel>
}
