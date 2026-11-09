import { ArrowRight, FileCheck2, FilePenLine, MapPin, SolarPanel, UserRound } from 'lucide-react'
import type { QuoteDirectoryEntry } from '../../domain/quotes'
import { Button, WorkflowSummary } from '../../shared/ui'
import './draft-quote-followup.css'

export function DraftQuoteFollowup({ detail, onReview }: { detail: QuoteDirectoryEntry; onReview: () => void }) {
  return <WorkflowSummary className="draftQuoteFollowup" title="Brouillon à terminer" description="Votre travail est enregistré. Reprenez là où vous vous êtes arrêté." icon={<FilePenLine size={23} />}
    items={[
      { icon: <UserRound size={17} />, label: 'Client renseigné', value: detail.client, detail: [detail.phone, detail.email].filter(Boolean).join(' · '), complete: true },
      { icon: <MapPin size={17} />, label: 'Site configuré', value: detail.city, detail: detail.address, complete: true },
      { icon: <SolarPanel size={17} />, label: 'Système enregistré', value: detail.amount.toLocaleString('fr-FR') + ' $', detail: 'Paiement ' + detail.payment.toLowerCase() + ' sélectionné', complete: true },
      { icon: <FileCheck2 size={17} />, label: 'Finalisation du devis', value: 'À terminer', detail: 'Vérifiez les équipements avant de partager le devis', complete: false },
    ]}
    nextTitle="Prochaine étape : finaliser le devis" nextDescription="Vérifiez la configuration, puis finalisez le devis pour pouvoir l’envoyer au client."
    actions={<Button type="button" onClick={onReview}>Reprendre le devis<ArrowRight size={17} /></Button>} />
}
