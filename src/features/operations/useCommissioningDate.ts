import { useEffect, useState } from 'react'
import { commissioningDate } from '../../domain/commissioning'
export const commissioningToday = () => commissioningDate(new Date().toISOString())
export function useCommissioningDate() {
  const [today, setToday] = useState(commissioningToday)
  useEffect(() => {
    const refresh = () => setToday(commissioningToday())
    const timer = window.setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  return today
}
