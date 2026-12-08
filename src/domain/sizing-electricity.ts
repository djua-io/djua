export const electricityProviders = { snel: 'SNEL', virunga: 'Virunga', socode: 'Socode', other: 'Autre' } as const
export const electricityConnections = { single: 'Monophasé · 230 V', three: 'Triphasé · 400 V', unknown: 'Je ne sais pas' } as const
export const electricityOutages = { frequent: 'Plusieurs fois par jour', daily: 'Tous les jours', weekly: 'Plusieurs fois par semaine', rare: 'Rarement' } as const

export type SizingElectricity = {
  connected: 'yes' | 'no' | ''
  provider: keyof typeof electricityProviders | ''
  otherProvider: string
  connection: keyof typeof electricityConnections | ''
  dailyHours: string
  monthlyBill: string
  monthlyUse: string
  outages: keyof typeof electricityOutages | ''
}
