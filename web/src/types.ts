// Mirrors SPEC.md §3 verbatim. Do not rename fields without updating SPEC.md and /engine.

export type Intensity = 'light' | 'moderate' | 'heavy' | 'very_heavy' // engine/schemas.py accepts very_heavy
export type WorkerType = 'new_hire' | 'returning'
export type PresetId = 'demo_normal' | 'demo_extreme_2025'

export interface Task {
  id: string
  name: string
  intensity: Intensity
  hours: number
  movable: boolean
  original_start: number
}

export interface Preset {
  id: PresetId
  label: string
  description: string
  site_name: string
  latitude: number
  longitude: number
  date: string
  shift_start_hour: number
  shift_end_hour: number
  tasks: Task[]
}

export interface AcclimatizationRequest {
  enabled: boolean
  worker_type: WorkerType
  day_number: number
  count: number
  assigned_task_name: string
  assigned_task_intensity: Intensity
}

export interface CompileRequest {
  site_name: string
  latitude: number
  longitude: number
  date: string
  use_cached_preset: PresetId | null
  shift_start_hour: number
  shift_end_hour: number
  tasks: Task[]
  acclimatization: AcclimatizationRequest
}

export interface HourlyWeather {
  hour: number
  air_temp_c: number
  rh_pct: number
  wind_ms: number
  solar_wm2: number
  est_wbgt_c: number
}

export interface ScheduleBlock {
  hour: number
  task_id: string | null // null = rest-only hour
  task_name: string
  intensity: Intensity | 'rest'
  work_minutes: number
  rest_minutes: number
  est_wbgt_c: number
  max_allowed_work_pct: number
  is_breach: boolean
  note: string
}

export interface BaselineSchedule {
  breach_hours: number
  productive_hours: number
  mandatory_rest_hours: number
  blocks: ScheduleBlock[]
}

export interface UnschedulableHours {
  task_name: string
  intensity: Intensity
  hours_short: number
}

export interface OptimizedSchedule {
  feasible_all_tasks: boolean
  breaches_removed: number
  remaining_breaches: number
  productive_hours_retained: number
  mandatory_rest_added_hours: number
  unschedulable_hours: UnschedulableHours[]
  blocks: ScheduleBlock[]
}

export interface AcclimatizationBlock {
  hour: number
  activity: string
  mode: 'real_task' | 'shade_rest'
  intensity: Intensity | 'rest'
  work_minutes: number
  rest_minutes: number
  est_wbgt_c: number
}

export interface AcclimatizationTrack {
  enabled: boolean
  worker_type: WorkerType
  day_number: number
  count: number
  guideline_source: string
  cap_pct: number
  active_work_hours: number
  shade_rest_hours: number
  blocks: AcclimatizationBlock[]
}

export interface Lookahead {
  available: boolean
  date: string
  recommended_deferral_slots: string[]
}

export interface CompileResponse {
  meta: {
    site_name: string
    latitude: number
    longitude: number
    date: string
    data_source: string
    wbgt_model: string
    disclaimer: string
  }
  hourly_weather: HourlyWeather[]
  baseline_schedule: BaselineSchedule
  optimized_schedule: OptimizedSchedule
  acclimatization_track: AcclimatizationTrack | null
  lookahead_tomorrow: Lookahead
}

export const WBGT_LABEL_ID = 'Estimasi ISBB / WBGT Luar Ruang (Open-Meteo · Liljegren 2008)'
export const WBGT_LABEL = 'Estimated Outdoor WBGT (Liljegren 2008 from Open-Meteo)'
export const DISCLAIMER =
  'Estimated Outdoor WBGT from Open-Meteo weather data (Liljegren 2008) — not a KAN-calibrated K3 measurement (Permenaker No. 5/2018 Pasal 62 ayat (1)).'

export const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00–${String(h + 1).padStart(2, '0')}:00`
