export const electricityConnections = { single: 'Monophasé · 230 V', three: 'Triphasé · 400 V', unknown: 'Je ne sais pas' } as const

export type SizingElectricity = {
  connected: 'yes' | 'no' | ''
  connection: keyof typeof electricityConnections | ''
}
