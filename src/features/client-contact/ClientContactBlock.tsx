import type { ReactNode } from 'react'
import { Mail, MessageCircle, Phone } from 'lucide-react'
import { Button, PhoneLink } from '../../shared/ui'

export type ContactClient = { name: string; phone: string; email?: string }

/** Contact identity and channel actions shared by visit planning and reminders. */
export function ClientContactBlock({ client, title = 'Contact client', children, showActions = true }: { client: ContactClient; title?: string; children?: ReactNode; showActions?: boolean }) {
  return <div className="clientContactBlock">
    <div className="scheduleContextTitle"><i><MessageCircle size={23} /></i><div><h2>{title}</h2><p>{client.name}{client.phone && <><br />{showActions ? client.phone : <PhoneLink phone={client.phone} />}</>}</p></div></div>
    {children}
    {showActions && <div className="scheduleActions">{client.phone && <><a className="button scheduleWhatsApp" href={'https://wa.me/' + client.phone.replace(/\D/g, '')} target="_blank" rel="noreferrer"><MessageCircle size={17} />WhatsApp</a><a className="button secondary" href={'tel:' + client.phone.replace(/[^\d+]/g, '')}><Phone size={17} />Appeler</a></>}{client.email ? <a className="button secondary" href={'mailto:' + client.email}><Mail size={17} />E-mail</a> : <><Button secondary type="button" disabled title="Adresse e-mail non renseignée"><Mail size={17} />E-mail</Button><span className="clientContactMissing">Adresse e-mail non renseignée</span></>}</div>}
  </div>
}
