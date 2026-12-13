// Preview Mock: a small client-side stand-in for /engine so the demo works offline.
// shortcut: greedy scheduler + hand-set WBGT curves, not the engine's solver or Liljegren model; the real numbers come from /engine.
import type {
  AcclimatizationBlock, CompileRequest, CompileResponse, HourlyWeather, Intensity, Preset, PresetId, ScheduleBlock, Task,
} from './types'
import { DISCLAIMER } from './types'

// Copied from data/permenaker_2018.json (Permenaker No. 5/2018 Lampiran, NAB ISBB). null = not permitted.
const BANDS: { pct: number; label: string; max: Record<Intensity, number | null> }[] = [
  { pct: 100, label: '75–100% band', max: { light: 31.0, moderate: 28.0, heavy: null, very_heavy: null } },
  { pct: 75, label: '50–75% band', max: { light: 31.0, moderate: 29.0, heavy: 27.5, very_heavy: null } },
  { pct: 50, label: '25–50% band', max: { light: 32.0, moderate: 30.0, heavy: 29.0, very_heavy: 28.0 } },
  { pct: 25, label: '0–25% band', max: { light: 32.5, moderate: 31.5, heavy: 30.5, very_heavy: 30.0 } },
]
const CAPS = { new_hire: [20, 40, 60, 80, 100], returning: [50, 60, 80, 100] }

export function band(intensity: Intensity, wbgt: number) {
  for (const b of BANDS) {
    const m = b.max[intensity]
    if (m !== null && wbgt <= m) return { pct: b.pct, note: `Permenaker ${b.label}` }
  }
  return { pct: 0, note: 'Above Permenaker NAB — no work allowed' }
}

export const DEFAULT_TASKS: Task[] = [
  { id: 't1', name: 'Pembesian (Rebar Tying)', intensity: 'heavy', hours: 2, movable: true, original_start: 11 },
  { id: 't2', name: 'Angkut Material Manual', intensity: 'heavy', hours: 2, movable: true, original_start: 13 },
  { id: 't3', name: 'Pemasangan Bekisting', intensity: 'moderate', hours: 2, movable: true, original_start: 9 },
  { id: 't4', name: 'Pengecekan & Rapih Alat (Teduh)', intensity: 'light', hours: 1, movable: true, original_start: 7 },
]

export const MOCK_PRESETS: Preset[] = [
  {
    id: 'demo_normal', label: 'Normal Hot Day', description: 'Bandung, typical dry-season day',
    site_name: 'Proyek Gedung Bandung', latitude: -6.9175, longitude: 107.6191, date: '2025-09-03',
    shift_start_hour: 7, shift_end_hour: 16, tasks: DEFAULT_TASKS,
  },
  {
    id: 'demo_extreme_2025', label: 'Extreme Heat Day — Oct 2025 Archive', description: 'Surabaya, October 2025 heat',
    site_name: 'Proyek Jalan Surabaya', latitude: -7.2575, longitude: 112.7521, date: '2025-10-18',
    shift_start_hour: 7, shift_end_hour: 16, tasks: DEFAULT_TASKS,
  },
]

// Air temp/RH/wind/solar are the cached Open-Meteo values in data/cache; WBGT is a hand-set approximation.
type Row = [number, number, number, number, number]
const WEATHER: Record<PresetId, Row[]> = {
  demo_normal: [
    [20.1, 88, 1.03, 109, 18.9], [23.2, 72, 1.0, 354, 21.8], [25.5, 63, 1.5, 590, 24.0],
    [27.6, 53, 2.35, 771, 25.6], [29.2, 45, 2.25, 924, 26.8], [30.2, 39, 2.31, 1000, 27.9],
    [30.3, 37, 2.55, 990, 27.8], [30.3, 37, 2.26, 896, 27.2], [29.9, 38, 2.02, 728, 26.3],
  ],
  demo_extreme_2025: [
    [30.6, 67, 1.56, 262, 26.8], [31.4, 60, 2.17, 482, 27.6], [32.3, 55, 2.52, 707, 28.9],
    [32.9, 53, 2.71, 861, 29.7], [33.4, 51, 2.55, 943, 30.3], [34.2, 46, 2.59, 982, 30.8],
    [34.7, 40, 3.38, 930, 30.7], [34.9, 35, 3.96, 797, 30.1], [33.9, 39, 4.92, 568, 29.2],
  ],
}

const WEIGHT: Record<Intensity, number> = { very_heavy: 4, heavy: 3, moderate: 2, light: 1 }
const r1 = (n: number) => Math.round(n * 10) / 10

function weatherFor(req: CompileRequest): HourlyWeather[] {
  const rows = WEATHER[req.use_cached_preset ?? 'demo_extreme_2025']
  const out: HourlyWeather[] = []
  for (let h = req.shift_start_hour; h < req.shift_end_hour; h++) {
    const [air_temp_c, rh_pct, wind_ms, solar_wm2, est_wbgt_c] = rows[Math.min(Math.max(h - 7, 0), rows.length - 1)]
    out.push({ hour: h, air_temp_c, rh_pct, wind_ms, solar_wm2, est_wbgt_c })
  }
  return out
}

export function mockCompile(req: CompileRequest): CompileResponse {
  const weather = weatherFor(req)
  const wbgtAt = new Map(weather.map((w) => [w.hour, w.est_wbgt_c]))
  const inShift = (h: number) => wbgtAt.has(h)

  // Baseline: every task at its original slot, full 60-min hours.
  const baseBlocks: ScheduleBlock[] = []
  for (const t of req.tasks) {
    for (let i = 0; i < Math.ceil(t.hours); i++) {
      const h = t.original_start + i
      if (!inShift(h)) continue
      const w = wbgtAt.get(h)!
      const b = band(t.intensity, w)
      const work = Math.round(Math.min(1, t.hours - i) * 60)
      baseBlocks.push({
        hour: h, task_id: t.id, task_name: t.name, intensity: t.intensity, work_minutes: work, rest_minutes: 0,
        est_wbgt_c: w, max_allowed_work_pct: b.pct, is_breach: work > b.pct * 0.6, note: work > b.pct * 0.6 ? 'PELANGGARAN NAB' : '',
      })
    }
  }
  baseBlocks.sort((a, b) => a.hour - b.hour)
  const breach_hours = baseBlocks.filter((b) => b.is_breach).length

  // Optimized: fixed tasks keep their slot; movable tasks go heaviest-first into the slot allowing the most work.
  const used = new Set<number>()
  const optBlocks: ScheduleBlock[] = []
  const unschedulable: CompileResponse['optimized_schedule']['unschedulable_hours'] = []
  const place = (t: Task, h: number, need: number) => {
    const w = wbgtAt.get(h)!
    const b = band(t.intensity, w)
    const work = Math.round(Math.min(need * 60, b.pct * 0.6))
    used.add(h)
    optBlocks.push({
      hour: h, task_id: t.id, task_name: t.name, intensity: t.intensity, work_minutes: work, rest_minutes: 60 - work,
      est_wbgt_c: w, max_allowed_work_pct: b.pct, is_breach: false, note: b.note,
    })
    return work / 60
  }
  const ordered = [...req.tasks].sort((a, b) => Number(a.movable) - Number(b.movable) || WEIGHT[b.intensity] - WEIGHT[a.intensity])
  const need = new Map(ordered.map((t) => [t.id, t.hours]))
  const bestSlot = (t: Task) => {
    let best = -1, bestPct = 0
    for (const w of weather) {
      const p = band(t.intensity, w.est_wbgt_c).pct
      if (!used.has(w.hour) && p > bestPct) { best = w.hour; bestPct = p }
    }
    return best
  }
  for (const t of ordered.filter((x) => !x.movable)) {
    for (let i = 0; i < Math.ceil(t.hours) && need.get(t.id)! > 0.01; i++) {
      const h = t.original_start + i
      if (inShift(h) && !used.has(h) && band(t.intensity, wbgtAt.get(h)!).pct > 0) need.set(t.id, need.get(t.id)! - place(t, h, need.get(t.id)!))
    }
  }
  // Pass 1: each movable task gets up to ceil(hours) best slots, so heavy work can't starve the rest. Pass 2: leftovers fill free slots.
  for (const pass of [1, 2]) {
    for (const t of ordered.filter((x) => x.movable)) {
      for (let n = 0; need.get(t.id)! > 0.01 && (pass === 2 || n < Math.ceil(t.hours)); n++) {
        const h = bestSlot(t)
        if (h < 0) break
        need.set(t.id, need.get(t.id)! - place(t, h, need.get(t.id)!))
      }
    }
  }
  for (const t of ordered) {
    const left = need.get(t.id)!
    if (left > 0.01) unschedulable.push({ task_name: t.name, intensity: t.intensity, hours_short: r1(left) })
  }
  const rest = (h: number): ScheduleBlock => ({ hour: h, task_id: null, task_name: 'Istirahat / Teduh (Jeda Panas)', intensity: 'rest', work_minutes: 0, rest_minutes: 60, est_wbgt_c: wbgtAt.get(h)!, max_allowed_work_pct: 0, is_breach: false, note: '' })
  for (const w of weather) {
    if (!used.has(w.hour)) optBlocks.push(rest(w.hour))
    if (!baseBlocks.some((b) => b.hour === w.hour)) baseBlocks.push(rest(w.hour))
  }
  baseBlocks.sort((a, b) => a.hour - b.hour)
  optBlocks.sort((a, b) => a.hour - b.hour)
  const retained = r1(optBlocks.reduce((s, b) => s + b.work_minutes, 0) / 60)
  const restAdded = r1(optBlocks.reduce((s, b) => s + b.rest_minutes, 0) / 60)

  // Acclimatization track (CDC/NIOSH): real task at normal intensity for the capped share, coolest hours first, then shade.
  const a = req.acclimatization
  let track: CompileResponse['acclimatization_track'] = null
  if (a.enabled) {
    const cap = CAPS[a.worker_type][Math.min(Math.max(a.day_number, 1), CAPS[a.worker_type].length) - 1]
    const totalTaskHours = req.tasks.reduce((s, t) => s + t.hours, 0)
    let left = (cap / 100) * totalTaskHours
    const work = new Map<number, number>()
    for (const w of [...weather].sort((x, y) => x.est_wbgt_c - y.est_wbgt_c)) {
      if (left <= 0.01) break
      const m = Math.round(Math.min(left * 60, band(a.assigned_task_intensity, w.est_wbgt_c).pct * 0.6))
      if (m > 0) { work.set(w.hour, m); left -= m / 60 }
    }
    const blocks: AcclimatizationBlock[] = weather.map((w) => {
      const m = work.get(w.hour) ?? 0
      return m > 0
        ? { hour: w.hour, activity: a.assigned_task_name, mode: 'real_task', intensity: a.assigned_task_intensity, work_minutes: m, rest_minutes: 60 - m, est_wbgt_c: w.est_wbgt_c }
        : { hour: w.hour, activity: 'Teduh / Istirahat (Shade & Hydration)', mode: 'shade_rest', intensity: 'rest', work_minutes: 0, rest_minutes: 60, est_wbgt_c: w.est_wbgt_c }
    })
    const active = r1([...work.values()].reduce((s, m) => s + m, 0) / 60)
    track = {
      enabled: true, worker_type: a.worker_type, day_number: a.day_number, count: a.count,
      guideline_source: 'CDC/NIOSH Acclimatization Schedule (real task intensity, duration-capped -> shade/rest)',
      cap_pct: cap, active_work_hours: active, shade_rest_hours: r1(weather.length - active), blocks,
    }
  }

  const next = new Date(req.date + 'T00:00:00Z')
  next.setUTCDate(next.getUTCDate() + 1)
  const feasible = unschedulable.length === 0
  return {
    meta: {
      site_name: req.site_name, latitude: req.latitude, longitude: req.longitude, date: req.date,
      data_source: req.use_cached_preset ? 'Preview Mock (cached Open-Meteo archive values)' : 'Preview Mock (synthetic curve — start the engine for real data)',
      wbgt_model: 'Liljegren et al. (2008) via lwbgt', disclaimer: DISCLAIMER,
    },
    hourly_weather: weather,
    baseline_schedule: { breach_hours, productive_hours: r1(req.tasks.reduce((s, t) => s + t.hours, 0)), mandatory_rest_hours: 0, blocks: baseBlocks },
    optimized_schedule: {
      feasible_all_tasks: feasible, breaches_removed: breach_hours, remaining_breaches: 0,
      productive_hours_retained: retained, mandatory_rest_added_hours: restAdded, unschedulable_hours: unschedulable, blocks: optBlocks,
    },
    acclimatization_track: track,
    lookahead_tomorrow: {
      available: !feasible, date: next.toISOString().slice(0, 10),
      recommended_deferral_slots: feasible ? [] : [`07:00–09:00 (Est. WBGT ${r1(weather[0].est_wbgt_c - 0.2)}°C)`],
    },
  }
}
