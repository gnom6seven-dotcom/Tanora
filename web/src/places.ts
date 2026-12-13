// Quick-jump locations: 5 recommended, plus the user's own saved in localStorage.
export interface Place { name: string; lat: number; lon: number }

export const RECOMMENDED: (Place & { chip: string })[] = [
  { chip: 'Grobogan, ID', name: 'Grobogan, Indonesia', lat: -7.03, lon: 110.92 },
  { chip: 'Tuban, ID', name: 'Tuban, Indonesia', lat: -6.9, lon: 112.06 },
  { chip: 'Gayo, ID', name: 'Aceh Tengah, Indonesia', lat: 4.62, lon: 96.85 },
  { chip: 'Eldoret, KE', name: 'Eldoret, Kenya', lat: 0.514, lon: 35.27 },
  { chip: 'Iowa, US', name: 'Ames, United States', lat: 42.03, lon: -93.62 },
]

const SAVED = 'tanora_saved_locations', DEFAULT = 'tanora_default_location'
const read = <T,>(k: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') ?? fallback } catch { return fallback } }
const write = (k: string, v: unknown) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode: not kept */ } }

export const samePlace = (a: Place, b: Place) => Math.abs(a.lat - b.lat) < 1e-4 && Math.abs(a.lon - b.lon) < 1e-4
export const loadSaved = (): Place[] => read<Place[]>(SAVED, []).filter((p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && typeof p.name === 'string')
export const storeSaved = (list: Place[]) => write(SAVED, list)
export const loadDefault = (): Place | null => { const p = read<Place | null>(DEFAULT, null); return p && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? p : null }
export const storeDefault = (p: Place | null) => write(DEFAULT, p)
