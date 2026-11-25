import { kinshasaCommunes } from './commissioning-address'

// Supported shop locations in the RDC. See the CENI 2023–2024 report,
// table « Répartition des sièges pour l’élection des conseillers communaux ».
const communesByCity = new Map<string, readonly string[]>([
  ['Kinshasa', kinshasaCommunes],
  ['Bukavu', ['Bagira', 'Ibanda', 'Kadutu']],
  ['Goma', ['Goma', 'Karisimbi']],
  ['Kananga', ['Kananga', 'Katoka', 'Lukonga', 'Ndesha', 'Nganza']],
  ['Kisangani', ['Kabondo', 'Kisangani', 'Lubunga', 'Makiso', 'Mangobo', 'Tshopo']],
  ['Kolwezi', ['Dilala', 'Manika']],
  ['Lubumbashi', ['Annexe', 'Kamalondo', 'Kampemba', 'Katuba', 'Kenya', 'Lubumbashi', 'Ruashi']],
  ['Matadi', ['Matadi', 'Mvuzi', 'Nzanza']],
  ['Mbuji-Mayi', ['Bipemba', 'Dibindi', 'Diulu', 'Kanshi', 'Muya']],
])

export const shopCities = [...communesByCity.keys()]
export const shopCommunes = (city: string) => communesByCity.get(city) ?? []
