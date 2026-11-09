/** Kinshasa communes, Journal officiel du 24 juin 2023, annex II.
 * https://www.ceni.cd/sites/default/files/2023-10/J.O.%20n%C2%B0%20sp%C3%A9cial%20du%2024%20juin%202023_REPARTITION%20DES%20SIEGES.pdf
 */
export const kinshasaCommunes = [
  'Bandalungwa', 'Barumbu', 'Bumbu', 'Gombe', 'Kalamu', 'Kasa-Vubu',
  'Kimbanseke', 'Kinshasa', 'Kintambo', 'Kisenso', 'Lemba', 'Limete',
  'Lingwala', 'Makala', 'Maluku', 'Masina', 'Matete', 'Mont-Ngafula',
  'Ndjili', 'Ngaba', 'Ngaliema', 'Ngiri-Ngiri', 'Nsele', 'Selembao',
] as const

export type CommissioningAddressDetails = { commune: string; neighborhood: string; street: string; number: string }

/** Preserve the free-text reference; never guess a street or house number from it. */
export function commissioningAddressDetails(record: { zone: string; addressDetails?: CommissioningAddressDetails }): CommissioningAddressDetails {
  if (record.addressDetails) return { ...record.addressDetails }
  return { commune: record.zone !== 'Kinshasa' && kinshasaCommunes.some(commune => commune === record.zone) ? record.zone : '', neighborhood: '', street: '', number: '' }
}
