// The Tanora engine, run in the browser: a line-for-line port of engine/physics.py, engine/weather.py
// and the /api/triage/batch route in engine/app.py, so the public GitHub Pages site needs no server.
// Keep it in step with the Python engine: web/scripts/parity.mjs compares the two on the same inputs.
import type { BatchRequest, Verdict } from './api'
import { COEF, CROPS } from './crops'

const SUN: Verdict = 'SUN_DRY_SAFE', FINISH: Verdict = 'SUN_FIRST_DRYER_FINISH', NOW: Verdict = 'DRYER_NOW', SELL: Verdict = 'SELL_WET_TODAY'
const REASONS: Record<Verdict, string> = {
  SUN_DRY_SAFE: 'Estimasi mencapai target dalam 48 jam. Ukur sebelum disimpan.',
  SUN_FIRST_DRYER_FINISH: 'Jemur dahulu, lalu selesaikan dengan pengering.',
  DRYER_NOW: 'Pengeringan alami terhambat. Gunakan pengering segera.',
  SELL_WET_TODAY: 'Pengering tidak tersedia atau kurang menguntungkan. Jual basah hari ini.',
}
const FIELDS = ['temperature_2m', 'relative_humidity_2m', 'shortwave_radiation', 'precipitation', 'wind_speed_10m'] as const
export interface WeatherPayload { hourly: Record<string, (number | string | null)[]> }

// --- Python built-ins the engine relies on --------------------------------------------------------
const int = Math.trunc // Python int() on a float cuts toward zero
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0) // sum() adds left to right, like this
const mean = (xs: number[]) => sum(xs) / xs.length
/** Python round(x, n): ties (exactly representable halves) go to the even digit. */
export function pyRound(x: number, n: number): number {
  // toFixed(100) prints the stored double's exact decimal digits, so a tie is only a real one (2.675 is 2.67499…).
  const [whole, frac] = Math.abs(x).toFixed(100).split('.')
  if (Math.abs(x) >= 1e21 || frac[n] !== '5' || /[^0]/.test(frac.slice(n + 1))) return Number(x.toFixed(n))
  let k = BigInt(whole + frac.slice(0, n))
  if (k % 2n === 1n) k += 1n // exact tie: to the even digit
  return Math.sign(x) * Number(k) / 10 ** n
}
/** Python f"{x:g}": 6 significant digits, trailing zeros dropped, exponent form outside 1e-4..1e6. */
export function pyG(x: number): string {
  if (x === 0) return '0'
  const [m, e] = x.toExponential(5).split('e'), exp = Number(e)
  if (exp < -4 || exp >= 6) return `${m.replace(/\.?0+$/, '')}e${exp < 0 ? '-' : '+'}${String(Math.abs(exp)).padStart(2, '0')}`
  return String(Number(x.toPrecision(6)))
}
const rupiah = (n: number) => `Rp ${n.toLocaleString('en-US')}`.replaceAll(',', '.')

// --- physics.py -----------------------------------------------------------------------------------
function crop(id: string) {
  const c = CROPS.find((x) => x.crop_id === id), k = COEF[id]
  if (!c || !k) throw new Error(`crop_id must be one of the ${CROPS.length} supported crops`)
  return { ...c, coefficients: k }
}

export function emc(tempC: number, rhFraction: number, cropId = 'corn'): number {
  const [a, b, c] = crop(cropId).coefficients
  const rh = Math.min(0.99, Math.max(0.05, rhFraction))
  const db = -Math.log(-(tempC + b) * Math.log(rh) / a) / c
  return 100 * db / (1 + db)
}

export const dryWeight = (wetKg: number, start: number, target = 14) => wetKg * (100 - start) / (100 - target)

interface Row { timestamp: string; temp_c: number; rh_pct: number; rain_mm: number; emc_pct: number; is_no_rain_trap: boolean; sun: number; wind: number }

export function conditions(payload: WeatherPayload, cropId = 'corn'): Row[] {
  const h = payload.hourly, target = crop(cropId).target_moisture_pct
  const cols = FIELDS.map((k) => h[k])
  if (!Array.isArray(h.time) || cols.some((c) => !Array.isArray(c) || c.length !== h.time.length)) throw new Error('Invalid weather')
  return h.time.map((stamp, i) => {
    const [t, rh, sun, rain, wind] = cols.map((c) => c[i]) as number[]
    if (![t, rh, sun, rain, wind].every((x) => typeof x === 'number' && Number.isFinite(x)) || !(rh >= 0 && rh <= 100)) throw new Error('Invalid weather')
    const floor = emc(t, rh / 100, cropId)
    return { timestamp: String(stamp), temp_c: t, rh_pct: rh, rain_mm: rain, emc_pct: floor, is_no_rain_trap: rain < 0.2 && floor > target, sun, wind }
  })
}

export function simulate(rows: Pick<Row, 'emc_pct' | 'rain_mm' | 'sun' | 'wind'>[], start: number, thickness = 5, target = 14): [number[], number] {
  let m = start, stalls = 0
  const trace: number[] = []
  for (const r of rows) {
    const floor = r.emc_pct
    if (r.rain_mm > 0.2) m = Math.min(start + 2, m + 0.15)
    else if (floor >= m) stalls += m > target ? 1 : 0
    else {
      // Screening coefficient per hour at 800 W/m², 7.2 km/h, 5 cm.
      const k = 0.1 * Math.min(Math.max(0, r.sun) / 800, 1.2) * Math.min(0.8 + r.wind / 36, 1.4)
      m += (floor - m) * (1 - Math.exp(-Math.min(0.32, k * 5 / thickness)))
    }
    trace.push(m)
  }
  return [trace, stalls]
}

const summary = (rows: Row[]) => ({ avg_rh_72h: pyRound(mean(rows.map((r) => r.rh_pct)), 2), total_rain_72h_mm: pyRound(sum(rows.map((r) => r.rain_mm)), 2) })

export function evaluate(rows: Row[], req: BatchRequest, start: number) {
  const target = crop(req.crop_id).target_moisture_pct
  const [trace, stalls] = simulate(rows, start, req.spread_thickness_cm, target)
  const wet = req.wet_weight_kg
  const dry = dryWeight(wet, start, target)
  const gross = dry * req.target_dry_price_per_kg
  const sale = int(wet * req.wet_buyer_price_per_kg)
  const dryer = int(gross - wet * req.dryer_fee_per_kg)
  const reached = Math.min(start, ...trace.slice(0, 48)) <= target
  const sun = int(reached ? gross : 0.82 * gross)
  // Day two is reserved for the dryer: the fee is charged on the day-one exit mass, never more than the wet mass.
  const intoDryer = Math.min(wet, dryWeight(wet, start, trace[23]))
  const finish = Math.min(int(gross - intoDryer * req.dryer_fee_per_kg), int(gross))
  // Sun-first needs a day the sun can actually use: no plan that starts on a wet field.
  const weatherOk = sum(rows.map((r) => r.rain_mm)) <= 15 && mean(rows.map((r) => r.rh_pct)) < 85 && sum(rows.slice(0, 24).map((r) => r.rain_mm)) <= 5
  const verdict: Verdict = reached ? SUN : weatherOk && start - trace[23] >= 3 && finish >= sale ? FINISH : dryer >= sale ? NOW : SELL
  const net = { SUN_DRY_SAFE: sun, SUN_FIRST_DRYER_FINISH: finish, DRYER_NOW: dryer, SELL_WET_TODAY: sale }[verdict]
  const economics = { sun_dry_net_rp: sun, dryer_net_rp: dryer, sell_wet_net_rp: sale, sun_first_dryer_net_rp: finish, best_option: verdict, rupiah_saved_vs_gamble: Math.max(0, net - sun) }
  return { verdict, trace, economics, net, stalls }
}

export function sensitivity(rows: Row[], req: BatchRequest) {
  const lo = int(req.start_moisture_min), hi = int(req.start_moisture_max)
  const first = evaluate(rows, req, lo).verdict
  for (let step = lo + 1; step <= hi; step++) {
    const verdict = evaluate(rows, req, step).verdict
    if (verdict !== first) return { status: 'FLIPS_AT_THRESHOLD' as const, flip_moisture_pct: step, summary_text: `Verdict flips to ${verdict} at >= ${step}% — measure with meter first` }
  }
  return { status: 'HOLDS_ACROSS_RANGE' as const, flip_moisture_pct: null, summary_text: `Verdict holds across ${lo}–${hi}% moisture` }
}

// --- app.py /api/triage/batch, given the weather ------------------------------------------------------
export function triage(req: BatchRequest, payload: WeatherPayload, source: string) {
  if (!(req.wet_weight_kg > 0)) throw new Error('wet_weight_kg must be greater than 0')
  if (req.start_moisture_max < req.start_moisture_min) throw new Error('Maximum moisture must be at least the minimum')
  const c = crop(req.crop_id)
  let rows: Row[]
  try { rows = conditions(payload, req.crop_id) } catch { throw new Error(UNAVAILABLE) }
  if (rows.length < 72) throw new Error(UNAVAILABLE)
  rows = rows.slice(0, 72)
  const meta = { crop_id: req.crop_id, crop_label: c.label, target_moisture_pct: c.target_moisture_pct, location_name: req.location_name, start_date: req.start_date, data_source: source }
  const start = (req.start_moisture_min + req.start_moisture_max) / 2
  const target = meta.target_moisture_pct
  const { verdict, trace, economics, net, stalls } = evaluate(rows, req, start)
  const robust = sensitivity(rows, req)
  const weight = dryWeight(req.wet_weight_kg, start, target)
  const metrics = {
    ...summary(rows), hours_above_target: trace.filter((m) => m > target).length,
    min_emc_72h: Math.min(...rows.map((r) => r.emc_pct)), no_rain_stall_hours: stalls,
    shrinkage_pct: 100 * (1 - weight / req.wet_weight_kg), dry_weight_kg: weight,
  }
  const hourly_series = rows.map((r, i) => ({ timestamp: r.timestamp, temp_c: r.temp_c, rh_pct: r.rh_pct, rain_mm: r.rain_mm, emc_pct: r.emc_pct, est_moisture_pct: trace[i], is_no_rain_trap: r.is_no_rain_trap }))
  const warning = robust.flip_moisture_pct ? ' Ukur kadar air dahulu karena keputusan bisa berubah.' : ''
  return {
    meta, verdict, robustness: robust, metrics, economics, hourly_series,
    whatsapp_text_id: `Tanora ${req.location_name}, ${req.start_date} | ${c.label} ${pyG(req.wet_weight_kg)} kg, target ${pyG(target)}%. ${REASONS[verdict]} Estimasi bersih ${rupiah(net)}.${warning}`,
  }
}

// --- weather.py ------------------------------------------------------------------------------------------
const UNAVAILABLE = '72-hour weather unavailable. Try a cached preset.'
const shift = (iso: string, days: number) => new Date(Date.parse(iso + 'T00:00:00Z') + days * 864e5).toISOString().slice(0, 10)
const localToday = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }

/** Archive once the 3-day window is at least 5 days old, otherwise the forecast API: the engine's rule. */
export async function weather(req: BatchRequest): Promise<[WeatherPayload, string]> {
  const end = shift(req.start_date, 2), archive = end <= shift(localToday(), -5)
  const base = archive ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast'
  const q = new URLSearchParams({ latitude: String(req.lat), longitude: String(req.lon), start_date: req.start_date, end_date: end, hourly: FIELDS.join(','), timezone: 'auto', wind_speed_unit: 'kmh' })
  try {
    const res = await fetch(`${base}?${q}`, { signal: AbortSignal.timeout(25000) })
    if (!res.ok) throw new Error(String(res.status))
    return [await res.json(), archive ? 'Open-Meteo Archive' : 'Open-Meteo Forecast']
  } catch { throw new Error(UNAVAILABLE) }
}

export async function runBatch(req: BatchRequest) {
  const [payload, source] = await weather(req)
  return triage(req, payload, source)
}
