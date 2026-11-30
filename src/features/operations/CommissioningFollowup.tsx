import { readWorkspaceSettings } from '../settings/data'
import { ArrowRight, CalendarClock, Check, ClockAlert, MapPin, Pencil, UserRound, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { commissioningDelayDays, commissioningInstallers, commissioningStatus, normalizeCommissioningRecord, type CommissioningRecord } from '../../domain/commissioning'
import { Button, PersonAvatar, WorkflowSummary } from '../../shared/ui'
import { formatOperationDate } from './operations-data'
import { readFieldTeam, technicianName } from './field-team'
import { commissioningTeamName } from './CommissioningTeamFields'
import fieldTeamPortrait from '../../assets/field-team-demo.png'

export function CommissioningFollowup({ record, today, canValidate, onEdit, onAdvance }: { record: CommissioningRecord; today: string; canValidate: boolean; onEdit: () => void; onAdvance: () => void }) {
  const status = commissioningStatus(record, today, readWorkspaceSettings().commissioning.graceDays)
  const { workflow } = normalizeCommissioningRecord(record)
  const late = status === 'En retard', done = status === 'Terminée', toPlan = status === 'À planifier'
  const days = commissioningDelayDays(record, today)
  return <WorkflowSummary className={late ? 'commissionFollowup--late' : ''}
    title={late ? 'Installation en retard' : done ? 'Installation terminée' : toPlan ? 'Installation à planifier' : 'Installation planifiée'}
    description={late ? `Le rendez-vous prévu le ${formatOperationDate(record.scheduledDate)} est dépassé de ${days} jour${days > 1 ? 's' : ''}. La fin de l’installation n’a pas encore été confirmée.` : done ? 'La mise en service est confirmée. Retrouvez l’installation et son suivi dans le parc solaire.' : toPlan ? 'Choisissez une date et un installateur pour organiser le passage.' : 'Le rendez-vous est enregistré. Retrouvez les détails du passage et confirmez sa réalisation une fois terminé.'}
    iconTone={late ? 'warning' : toPlan ? 'accent' : 'success'} icon={late ? <ClockAlert size={23} /> : <Check size={23} />}
    items={[
      { label: late ? 'Rendez-vous dépassé' : 'Rendez-vous prévu', value: formatOperationDate(record.scheduledDate), detail: workflow.timeSlot || 'Créneau non renseigné', icon: <CalendarClock size={17} />, complete: Boolean(record.scheduledDate && workflow.timeSlot), showStatusIcon: false },
      { label: 'Équipe d’installation', value: commissioningTeamName(commissioningInstallers(record)), detail: 'Équipe du passage sur site', icon: <Wrench size={17} />, complete: Boolean(record.technicianId), avatar: <PersonAvatar key={record.technicianId} name={record.technicianId ? technicianName(record.technicianId) : ''} src={record.technicianId ? readFieldTeam(record.shopId).find(t=>t.id===record.technicianId)?.photo || fieldTeamPortrait : undefined} /> },
      { label: 'Client', value: record.client, detail: record.phone || 'Téléphone non renseigné', icon: <UserRound size={17} />, complete: Boolean(record.client), showStatusIcon: false },
      { label: 'Site d’installation', value: record.zone, detail: record.address || 'Adresse non renseignée', icon: <MapPin size={17} />, complete: Boolean(record.address), showStatusIcon: false },
    ]}
    nextTitle={late ? 'Prochaine étape : confirmer ou replanifier le passage' : done ? 'Suivre l’installation dans le parc solaire' : toPlan ? 'Organiser le rendez-vous' : 'Prochaine étape : confirmer la réalisation'}
    nextDescription={late ? 'Contactez le client ou l’installateur. Si les travaux ont eu lieu, confirmez la fin ; sinon choisissez un nouveau rendez-vous.' : done ? `Terminée par ${workflow.validatedBy || 'un responsable'}.${workflow.validatedAt ? ' Le ' + formatOperationDate(workflow.validatedAt) + '.' : ''}` : 'Une fois les travaux réalisés et le système opérationnel, confirmez que l’installation est terminée.'}
    actions={done ? <Link className="button" to={'/installations/' + record.installationId}>Voir dans le parc<ArrowRight size={17} /></Link> : <>
      {late && <Button type="button" onClick={onEdit}><CalendarClock size={17} />Replanifier l’installation</Button>}
      {!toPlan && <Button secondary={late} type="button" disabled={!canValidate} onClick={onAdvance}><Check size={17} />Marquer comme terminée</Button>}
      {!late && <Button secondary type="button" onClick={onEdit}><Pencil size={16} />{toPlan ? 'Planifier l’installation' : 'Modifier le rendez-vous'}</Button>}
      {!toPlan && !canValidate && <p className="commissionHint">Votre profil ne permet pas de terminer une mise en service.</p>}
    </>} />
}
