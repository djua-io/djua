import { useEffect, useState } from 'react'
import { cachedCitySolar, lookupCitySolar } from './nasa-power'
import type { SeasonalSolar } from '../../domain/sizing-technical'

export function useCitySolarResource(city: string) {
  const [state, setState] = useState<{ city: string; data: SeasonalSolar | undefined }>()
  useEffect(() => {
    if (!city) return
    let current = true
    void lookupCitySolar(city).then(data => { if (current) setState({ city, data }) })
    return () => { current = false }
  }, [city])
  const estimate = cachedCitySolar(city)
  return { resource: (state?.city === city ? state.data : undefined) ?? estimate, loading: Boolean(city && state?.city !== city && !estimate) }
}
