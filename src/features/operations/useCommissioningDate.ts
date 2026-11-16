import { useEffect, useState } from 'react'
import { readWorkspaceSettings, settingsChanged } from '../settings/data'
import { commissioningDate } from '../../domain/commissioning'
export const commissioningToday = () => commissioningDate(new Date().toISOString(), readWorkspaceSettings().organization.timezone)
export function useCommissioningDate() {
  const [today, setToday] = useState(commissioningToday)
  useEffect(() => {
    const refresh = () => setToday(commissioningToday())
    const timer = window.setInterval(refresh, 60000)
    window.addEventListener('focus', refresh); window.addEventListener(settingsChanged, refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); window.removeEventListener(settingsChanged, refresh) }
  }, [])
  return today
}
