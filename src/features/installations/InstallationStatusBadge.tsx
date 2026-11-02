import { ArrowDown, ArrowUp, CircleAlert, Radio, ShieldCheck, Sun, TriangleAlert, Wifi } from 'lucide-react'

type InstallationStatusBadgeProps = {
  text: string
  kind: 'normal' | 'watch' | 'critical' | 'offline' | 'high' | 'low' | 'online' | 'secure'
}

export function InstallationStatusBadge({ text, kind }: InstallationStatusBadgeProps) {
  const Icon = kind === 'secure' ? ShieldCheck : kind === 'normal' ? Sun : kind === 'online' ? Wifi : kind === 'offline' ? Radio : kind === 'critical' ? CircleAlert : kind === 'high' ? ArrowUp : kind === 'low' ? ArrowDown : TriangleAlert
  return <span className={'parkPill ' + kind}><Icon size={13} />{text}</span>
}
