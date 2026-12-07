export function formatApplianceEnergy(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(2)} kWh` : `${Math.round(value)} Wh`
}
