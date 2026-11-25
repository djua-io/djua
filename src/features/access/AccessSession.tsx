import { useEffect, useState } from 'react'
import { accessChanged, accessDirectory, currentUser, readAccess } from './access-repository'
export function useAccessSession(withWork = false) {
 const [, refresh] = useState(0)
 useEffect(() => { const update = () => refresh(value => value + 1); window.addEventListener(accessChanged, update); window.addEventListener('storage', update); window.addEventListener('focus', update); const timer = window.setInterval(update, 30000); return () => { window.removeEventListener(accessChanged, update); window.removeEventListener('storage', update); window.removeEventListener('focus', update); window.clearInterval(timer) } }, [])
 const user = currentUser()
 return { user, data: withWork ? accessDirectory(user?.organizationId ?? null) : readAccess() }
}
