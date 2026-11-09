import { sizingCustomerName, type SizingCustomerContext } from '../../../domain/sizing-customer'

export function SizingCustomerSummary({ customer }: { customer: SizingCustomerContext }) {
  return <>
    <div><dt>Client</dt><dd>{sizingCustomerName(customer)}</dd></div>
    {customer.phone && <div><dt>Téléphone</dt><dd>{customer.phone}</dd></div>}
    {customer.email && <div><dt>E-mail</dt><dd>{customer.email}</dd></div>}
    {customer.address && <div><dt>Adresse</dt><dd>{customer.address}</dd></div>}
    {customer.location && <div><dt>Localisation</dt><dd>{customer.location.lat.toFixed(4)}, {customer.location.lng.toFixed(4)}</dd></div>}
    {customer.budget && <div><dt>Budget maximum {customer.budget.frequency === 'monthly' ? 'mensuel' : 'total'}</dt><dd>{customer.budget.amount.toLocaleString('fr-FR')} $</dd></div>}
  </>
}
