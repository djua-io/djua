import type { kitInstallments } from '../../domain/kits'
import { kitMoney } from './kit-format'

export function KitInstallmentRows({ schedule }: { schedule: NonNullable<ReturnType<typeof kitInstallments>> }) {
  return <>
    <dt>Souscription</dt><dd>{kitMoney(schedule.firstPayment)}</dd>
    <dt>Durée de paiement</dt><dd>{schedule.months} mois</dd>
    <dt>Réabonnement mensuel</dt><dd>{kitMoney(schedule.monthly)}</dd>
    {schedule.lastPayment !== schedule.monthly && <><dt>Dernière mensualité</dt><dd>{kitMoney(schedule.lastPayment)}</dd></>}
  </>
}
