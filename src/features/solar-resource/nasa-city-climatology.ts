// NASA POWER climatology, ALLSKY_SFC_SW_DWN in kWh/m²/day at public city centers.
// Monthly means in January-to-December order. https://power.larc.nasa.gov/docs/services/api/temporal/climatology/
export const nasaCityClimatology: Record<string, { coordinates: [number, number]; years: string; monthly: number[] }> = {
  'Bukavu': { coordinates: [-2.51, 28.86], years: '2001–2025', monthly: [4.6236, 5.0138, 5.1348, 4.9927, 4.9541, 4.7146, 4.7532, 4.6994, 4.8391, 4.7652, 4.549, 4.5286] },
  'Goma': { coordinates: [-1.68, 29.23], years: '2001–2025', monthly: [4.8218, 5.0338, 4.9164, 4.7179, 4.6262, 4.6704, 4.8682, 4.8446, 5.0285, 4.8509, 4.6399, 4.6603] },
  'Kananga': { coordinates: [-5.9, 22.42], years: '2001–2025', monthly: [4.753, 4.985, 5.213, 5.1727, 4.9663, 4.6958, 4.3862, 4.3111, 4.9205, 5.2171, 5.1564, 4.7731] },
  'Kinshasa': { coordinates: [-4.32, 15.31], years: '2001–2025', monthly: [4.7897, 4.7866, 5.1132, 4.9193, 4.4033, 3.9768, 4.0584, 4.1683, 4.3661, 4.3541, 4.6027, 4.4726] },
  'Kisangani': { coordinates: [0.52, 25.2], years: '2001–2025', monthly: [5.0698, 5.2027, 5.2514, 5.0652, 4.8101, 4.2485, 4.0238, 4.1014, 4.7554, 4.8331, 4.692, 4.6853] },
  'Kolwezi': { coordinates: [-10.72, 25.47], years: '2001–2025', monthly: [4.7657, 4.9618, 5.1626, 5.5798, 5.7809, 5.6026, 5.681, 5.7919, 5.8793, 5.6731, 5.1276, 4.854] },
  'Lubumbashi': { coordinates: [-11.66, 27.48], years: '2001–2025', monthly: [5.1274, 5.2634, 5.4751, 5.6438, 5.7391, 5.5584, 5.6981, 6.101, 6.4915, 6.4498, 5.8423, 5.2058] },
  'Matadi': { coordinates: [-5.82, 13.45], years: '2001–2025', monthly: [4.5806, 4.758, 5.0837, 4.6411, 3.8129, 3.4298, 3.4322, 3.378, 3.3917, 3.5266, 4.3363, 4.188] },
  'Mbuji-Mayi': { coordinates: [-6.14, 23.59], years: '2001–2025', monthly: [4.8696, 5.1463, 5.3494, 5.4343, 5.3717, 5.1667, 5.0076, 4.6958, 4.9901, 5.2651, 5.2394, 4.933] },
}
