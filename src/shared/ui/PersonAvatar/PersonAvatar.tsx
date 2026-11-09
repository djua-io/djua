import { useState } from 'react'
import { UserRound } from 'lucide-react'
import './person-avatar.css'

export function PersonAvatar({ name, src, size = 44 }: { name: string; src?: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  return <span className="personAvatar" style={{ width: size, height: size }} aria-hidden="true">{src && !failed ? <img src={src} alt="" width={size} height={size} onError={() => setFailed(true)} /> : name ? name.split(/\s+/).map(part => part[0]).slice(0, 2).join('') : <UserRound size={22} />}</span>
}
