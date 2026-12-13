// Step 2 defaults. Prefers the engine's POST /api/estimate-defaults; until it exists, applies the same rule here
// (HANDOFF.md 2026-12-13 20:40). Prices stay in the engine's unit, Rp/kg; `currency` is only the display preference.
import type { Crop } from './crops'
import { pyRound } from './localEngine'

export interface Range { min: number; max: number }
export interface Estimate {
  crop_id: string
  region: 'ID' | 'GLOBAL'
  currency: 'IDR' | 'USD'
  recent_7d: { rain_mm: number; avg_rh_pct: number } | null
  wet_week: boolean
  moisture_fresh: Range
  moisture_air_dried: Range
  target_dry_price_per_kg: number
  wet_buyer_price_per_kg: number
  dryer_fee_per_kg: number
  spread_thickness_cm: number
  basis: string
  source: 'engine' | 'browser'
}

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const isoShift = (iso: string, days: number) => new Date(Date.parse(iso + 'T00:00:00Z') + days * 864e5).toISOString().slice(0, 10)

const SPREAD = 5

export const inIndonesia = (lat: number, lon: number) => lat >= -11 && lat <= 6 && lon >= 95 && lon <= 141

/** The rule itself, shared by tests and the fallback. Pure: no network. */
export function applyRule(crop: Crop, lat: number, lon: number, recent: Estimate['recent_7d']): Omit<Estimate, 'basis' | 'source'> {
  const wet = !!recent && (recent.rain_mm > 25 || recent.avg_rh_pct > 82)
  // Mirrors engine/app.py estimate(): +2 points at most in a wet week, range at most SPREAD points wide.
  const min = crop.default_moisture_min + (wet ? 2 : 0)
  const fresh = { min, max: Math.min(crop.default_moisture_max + (wet ? 2 : 0), min + SPREAD) }
  const floor = crop.target_moisture_pct + 2
  const region = inIndonesia(lat, lon) ? 'ID' : 'GLOBAL'
  return {
    crop_id: crop.crop_id, region, currency: region === 'ID' ? 'IDR' : 'USD', recent_7d: recent, wet_week: wet,
    moisture_fresh: fresh,
    moisture_air_dried: { min: Math.max(floor, fresh.min - 5), max: Math.max(floor + 1, fresh.max - 5) },
    target_dry_price_per_kg: crop.default_dry_price_per_kg, wet_buyer_price_per_kg: crop.default_wet_price_per_kg,
    dryer_fee_per_kg: crop.default_dryer_fee_per_kg, spread_thickness_cm: 5,
  }
}
if (import.meta.env.DEV) {
  const corn = { crop_id: 'corn', label: 'Corn', target_moisture_pct: 14, default_moisture_min: 22, default_moisture_max: 28, default_dry_price_per_kg: 6400, default_wet_price_per_kg: 4200, default_dryer_fee_per_kg: 350, standard_ref: '' }
  const w = applyRule(corn, -7, 110, { rain_mm: 30, avg_rh_pct: 70 }), d = applyRule(corn, 30, 75, { rain_mm: 2, avg_rh_pct: 60 })
  console.assert(w.moisture_fresh.min === 24 && w.moisture_fresh.max === 29 && w.region === 'ID', 'wet week +2, at most 5 wide, Indonesia')
  console.assert(d.moisture_fresh.min === 22 && d.moisture_fresh.max === 27 && d.moisture_air_dried.min === 17 && d.currency === 'USD', 'dry week, global, air-dried -5')
}

/** Last 7 days before the harvest date: archive for older windows, forecast API for the last few days. */
async function recentWeek(lat: number, lon: number, start: string, signal: AbortSignal): Promise<Estimate['recent_7d']> {
  const from = isoShift(start, -7), to = isoShift(start, -1)
  const local = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
  const old = to <= isoShift(local, -6) // engine/weather.py recent_week: archive once the last day is 6+ days old
  const base = old ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast'
  const res = await fetch(`${base}?latitude=${lat}&longitude=${lon}&start_date=${from}&end_date=${to}&daily=precipitation_sum,relative_humidity_2m_mean&timezone=auto`, { signal })
  const d = (await res.json()).daily
  const rain: number[] = (d?.precipitation_sum ?? []).filter((x: number | null) => x != null)
  const rh: number[] = (d?.relative_humidity_2m_mean ?? []).filter((x: number | null) => x != null)
  if (!rain.length || !rh.length) throw new Error('no weather')
  // Rounded to 1 decimal like the engine, so a borderline week gets the same wet/dry call.
  return { rain_mm: pyRound(rain.reduce((a, b) => a + b, 0), 1), avg_rh_pct: pyRound(rh.reduce((a, b) => a + b, 0) / rh.length, 1) }
}

export const ESTIMATE_BUDGET_MS = 3500

/** Never hangs: engine, then Open-Meteo direct, all within one 3.5 s budget; past it, regional crop defaults. */
export async function estimateDefaults(crop: Crop, lat: number, lon: number, start_date: string): Promise<Estimate> {
  const deadline = AbortSignal.timeout(ESTIMATE_BUDGET_MS)
  if (!import.meta.env.VITE_ENGINE) try {
    const res = await fetch(API + '/api/estimate-defaults', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ crop_id: crop.crop_id, lat, lon, start_date }), signal: deadline })
    if (res.ok) return { ...(await res.json()), source: 'engine' }
  } catch { /* engine down or too slow: same rule here */ }
  let recent: Estimate['recent_7d'] = null
  if (!deadline.aborted) try { recent = await recentWeek(lat, lon, start_date, deadline) } catch { /* timed out or offline: crop defaults */ }
  const est = applyRule(crop, lat, lon, recent)
  return { ...est, basis: '', source: 'browser' }
}
