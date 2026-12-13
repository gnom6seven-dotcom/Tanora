// Tanora engine client. Shapes follow drygate_technical_specification.md §5.
// normalize*() also accepts the older corn-only engine (hours_above_14pct, no crop meta).
import { CROPS, mergeCrops, type Crop, type CropId } from './crops'
import { runBatch } from './localEngine'

export type Verdict = 'SUN_DRY_SAFE' | 'SUN_FIRST_DRYER_FINISH' | 'DRYER_NOW' | 'SELL_WET_TODAY'

export interface Prices { dryer_fee_per_kg: number; wet_buyer_price_per_kg: number; target_dry_price_per_kg: number }
export interface Place { lat: number; lon: number; location_name: string; start_date: string }
export interface Grain { wet_weight_kg: number; start_moisture_min: number; start_moisture_max: number; spread_thickness_cm: number }
export type BatchRequest = { crop_id: CropId } & Place & Grain & Prices
export interface Farmer extends Grain { farmer_name: string }
export type CoopRequest = { crop_id: CropId; dryer_slots_72h: number; batches: Farmer[] } & Place & Prices

export interface HourRow { timestamp: string; temp_c: number; rh_pct: number; rain_mm: number; emc_pct: number; est_moisture_pct: number; is_no_rain_trap: boolean }
export interface Meta { crop_id: CropId; crop_label: string; target_moisture_pct: number; location_name: string; start_date: string; data_source: string }
export interface BatchResult {
  meta: Meta
  verdict: Verdict
  robustness: { status: 'HOLDS_ACROSS_RANGE' | 'FLIPS_AT_THRESHOLD'; flip_moisture_pct: number | null; summary_text: string }
  metrics: { hours_above_target: number; no_rain_stall_hours: number; min_emc_72h: number; avg_rh_72h: number; total_rain_72h_mm: number; shrinkage_pct: number; dry_weight_kg: number }
  economics: { sun_dry_net_rp: number; dryer_net_rp: number; sell_wet_net_rp: number; best_option: string; rupiah_saved_vs_gamble: number; sun_first_dryer_net_rp?: number /* added 2026-12-13; older responses lack it */ }
  hourly_series: HourRow[]
  whatsapp_text_id: string
}
export interface QueueRow {
  rank: number; farmer_name: string; wet_weight_kg: number; moisture_range: string; assigned_slot: string | null
  verdict: Verdict; hours_above_target: number; net_revenue_rp: number; reason_id: string; whatsapp_text_id: string
}
export interface CoopResult {
  meta: Meta
  weather_summary: { avg_rh_72h: number; total_rain_72h_mm: number; no_rain_stall_hours: number }
  queue: QueueRow[]
  coop_whatsapp_summary_id: string
}

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
/** Public build (GitHub Pages): no server, so the engine runs in the page (localEngine.ts, checked against the Python engine). */
export const BROWSER_ENGINE = import.meta.env.VITE_ENGINE === 'browser'

/** Engine errors come back as { error: { message } }; a dead socket becomes one plain sentence. */
async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(API + path, body === undefined ? undefined : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
  } catch {
    throw new Error(`Engine not reachable at ${API}.`)
  }
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new Error(json?.error?.message ?? `Engine error ${res.status}`)
  return json as T
}

/** Fill crop meta for old engines, and refuse a result computed for a different crop than asked. */
function meta(raw: Partial<Meta> & { location_name: string; start_date: string; data_source: string }, asked: CropId): Meta {
  const got = raw.crop_id ?? 'corn' // the corn-only engine has no crop_id and silently computes corn
  const known = CROPS.find((c) => c.crop_id === got)
  if (got !== asked) throw new Error(`This engine does not support "${asked}" yet: it computed ${got}, so the result is hidden.`)
  return { ...raw, crop_id: got, crop_label: raw.crop_label ?? known?.label ?? got, target_moisture_pct: raw.target_moisture_pct ?? known?.target_moisture_pct ?? 14 }
}
type Loose<T> = T & Record<string, unknown>
export function normalizeBatch(r: Loose<BatchResult>, asked: CropId): BatchResult {
  const m = r.metrics as Loose<BatchResult['metrics']>
  return { ...r, meta: meta(r.meta, asked), metrics: { ...m, hours_above_target: m.hours_above_target ?? (m.hours_above_14pct as number) } }
}
export function normalizeCoop(r: Loose<CoopResult>, asked: CropId): CoopResult {
  const q = r.queue.map((x) => ({ ...x, hours_above_target: x.hours_above_target ?? ((x as Loose<QueueRow>).hours_above_14pct as number) }))
  return { ...r, meta: meta(r.meta, asked), queue: q }
}

export const health = () => (BROWSER_ENGINE ? Promise.resolve(true) : call<{ status: string }>('/api/health').then((h) => h.status === 'ok', () => false))
export const getCrops = () => (BROWSER_ENGINE ? Promise.resolve(mergeCrops(null)) : call<{ crops: Crop[] }>("/api/crops").then((r) => mergeCrops(r.crops), () => mergeCrops(null)))
export const auditBatch = (req: BatchRequest) =>
  (BROWSER_ENGINE ? runBatch(req).then((r) => r as unknown as Loose<BatchResult>) : call<Loose<BatchResult>>('/api/triage/batch', req))
    .then((r) => normalizeBatch(r, req.crop_id))
export const allocate = (req: CoopRequest) => call<Loose<CoopResult>>('/api/triage/coop', req).then((r) => normalizeCoop(r, req.crop_id))
