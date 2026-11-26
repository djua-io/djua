export function PhoneLink({ phone }: { phone?: string }) {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  if (!digits) return <>{phone}</>
  const number = (phone.trimStart().startsWith('+') ? '+' : '') + digits
  return <a className="tablePhoneLink" href={`tel:${number}`}>{phone}</a>
}
