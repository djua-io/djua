import type { InstallationSummary } from './installations'

export type InstallationListFilters = {
  production: 'all' | 'normal' | 'low' | 'high'
  consumption: 'all' | 'normal' | 'low' | 'high'
  integrity: 'all' | 'confirmed' | 'check'
  lastData: 'all' | '15m' | '1h' | '24h' | 'older'
}

export const defaultInstallationFilters: InstallationListFilters = {
  production: 'all',
  consumption: 'all',
  integrity: 'all',
  lastData: 'all',
}

export function installationMatchesFilters(installation: InstallationSummary, filters: InstallationListFilters): boolean {
  const energyMatches = (value: string, filter: InstallationListFilters['production']) =>
    filter === 'all' || value === ({ normal: 'Normale', low: 'Plus faible', high: 'Plus élevée' } as const)[filter]
  const needsCheck = installation.positionNeedsCheck || installation.integrityNeedsCheck
  const latestDataMatches = filters.lastData === 'all'
    || (filters.lastData === 'older' ? installation.lastDataAgeMinutes > 1440
      : installation.lastDataAgeMinutes <= ({ '15m': 15, '1h': 60, '24h': 1440 } as const)[filters.lastData])

  return energyMatches(installation.production, filters.production)
    && energyMatches(installation.consumption, filters.consumption)
    && (filters.integrity === 'all' || (filters.integrity === 'check' ? needsCheck : !needsCheck))
    && latestDataMatches
}
