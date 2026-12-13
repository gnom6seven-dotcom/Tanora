// Offline fallback for the city search, so it still works with Wi-Fi off. Centre points, rounded.
export interface Place { name: string; region: string; lat: number; lon: number }

export const CITIES: Place[] = [
  { name: 'Jakarta Utara', region: 'DKI Jakarta', lat: -6.138, lon: 106.863 },
  { name: 'Jakarta Pusat', region: 'DKI Jakarta', lat: -6.186, lon: 106.834 },
  { name: 'Jakarta Selatan', region: 'DKI Jakarta', lat: -6.261, lon: 106.81 },
  { name: 'Surabaya', region: 'Jawa Timur', lat: -7.2575, lon: 112.7521 },
  { name: 'Bandung', region: 'Jawa Barat', lat: -6.9175, lon: 107.6191 },
  { name: 'Bekasi', region: 'Jawa Barat', lat: -6.2383, lon: 106.9756 },
  { name: 'Tangerang', region: 'Banten', lat: -6.1783, lon: 106.6319 },
  { name: 'Depok', region: 'Jawa Barat', lat: -6.4025, lon: 106.7942 },
  { name: 'Bogor', region: 'Jawa Barat', lat: -6.595, lon: 106.8166 },
  { name: 'Karawang', region: 'Jawa Barat', lat: -6.3227, lon: 107.3376 },
  { name: 'Semarang', region: 'Jawa Tengah', lat: -6.9667, lon: 110.4167 },
  { name: 'Karanganyar', region: 'Jawa Tengah', lat: -7.5961, lon: 110.9508 },
  { name: 'Surakarta (Solo)', region: 'Jawa Tengah', lat: -7.5755, lon: 110.8243 },
  { name: 'Yogyakarta', region: 'DI Yogyakarta', lat: -7.7956, lon: 110.3695 },
  { name: 'Malang', region: 'Jawa Timur', lat: -7.9666, lon: 112.6326 },
  { name: 'Gresik', region: 'Jawa Timur', lat: -7.1556, lon: 112.6553 },
  { name: 'Cilegon', region: 'Banten', lat: -6.0025, lon: 106.0111 },
  { name: 'Medan', region: 'Sumatera Utara', lat: 3.5952, lon: 98.6722 },
  { name: 'Palembang', region: 'Sumatera Selatan', lat: -2.9761, lon: 104.7754 },
  { name: 'Pekanbaru', region: 'Riau', lat: 0.5071, lon: 101.4478 },
  { name: 'Batam', region: 'Kepulauan Riau', lat: 1.0456, lon: 104.0305 },
  { name: 'Makassar', region: 'Sulawesi Selatan', lat: -5.1477, lon: 119.4327 },
  { name: 'Balikpapan', region: 'Kalimantan Timur', lat: -1.2379, lon: 116.8529 },
  { name: 'Denpasar', region: 'Bali', lat: -8.6705, lon: 115.2126 },
  { name: 'Pontianak', region: 'Kalimantan Barat', lat: -0.0263, lon: 109.3425 },
]

/** Nearest offline city, used when reverse geocoding is unavailable. */
export function nearestCity(lat: number, lon: number): Place {
  return CITIES.reduce((best, c) => (Math.hypot(c.lat - lat, c.lon - lon) < Math.hypot(best.lat - lat, best.lon - lon) ? c : best))
}
