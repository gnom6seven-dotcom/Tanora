// Shared plain-language vocabulary for the guided flow.
import type { Intensity } from './types'

export const EFFORT: Record<Intensity, { label: string; cue: string; dot: string; pill: string }> = {
  light: { label: 'Ringan', cue: 'Kerja ringan / teduh, bisa ngobrol santai', dot: 'bg-safe', pill: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  moderate: { label: 'Sedang', cue: 'Kerja berdiri/jalan stabil, keringat sedang', dot: 'bg-amber', pill: 'bg-amber-50 text-amber-900 ring-amber-200' },
  heavy: { label: 'Berat', cue: 'Angkat beban / kerja keras di luar ruang', dot: 'bg-heat', pill: 'bg-orange-50 text-orange-900 ring-orange-200' },
  very_heavy: { label: 'Sangat Berat', cue: 'Tenaga maksimal terus-menerus', dot: 'bg-breach', pill: 'bg-red-50 text-red-900 ring-red-200' },
}
export const INTENSITIES = Object.keys(EFFORT) as Intensity[]

export const hh = (h: number) => `${String(h).padStart(2, '0')}:00`

const DAYS = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB']
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES']
/** "2025-10-18" -> "SAB, 18 OKT 2025" */
export function dateBadge(iso: string) {
  const d = new Date(iso + 'T00:00:00Z')
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}
export const dateLong = (iso: string) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Heat severity colour for an estimated WBGT value (Permenaker heavy-work lines 27.5 / 29.0). */
export const heatTone = (c: number) => (c < 27.5 ? '#059669' : c < 29 ? '#D97706' : '#DC2626')
