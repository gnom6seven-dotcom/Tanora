# JadwalTeduh — Frozen Specification & API Contract (READ-ONLY)

**Both agents (`/engine` and `/web`) MUST follow this contract verbatim. Do not change field names without updating both sides.**

## 1. Shift & Preset Rules (Honesty-First)
- Shift slots use half-open range `[shift_start_hour, shift_end_hour)` -> default `7` to `16` = **9 hourly slots** (`07:00–08:00` through `15:00–16:00`).
- **Identical Workload Rule:** Both `demo_normal` and `demo_extreme_2025` MUST use the **exact same 7.0-hour task list** so only real weather changes between normal and extreme days:
  1. `t1`: `Pembesian (Rebar Tying)` | `heavy` | `2` hrs | `movable: true` | `original_start: 11`
  2. `t2`: `Angkut Material Manual` | `heavy` | `2` hrs | `movable: true` | `original_start: 13`
  3. `t3`: `Pemasangan Bekisting` | `moderate` | `2` hrs | `movable: true` | `original_start: 9`
  4. `t4`: `Pengecekan & Rapih Alat (Teduh)` | `light` | `1` hr | `movable: true` | `original_start: 7`

## 2. Honesty & Copy Guardrails
- Every thermal reading MUST be labeled: `"Estimated Outdoor WBGT from Open-Meteo weather data (Liljegren 2008) — not a KAN-calibrated K3 measurement (Permenaker No. 5/2018 Pasal 62 ayat (1))."`
- **Strictly Forbidden Copy:** Never use `"Zero-Wage-Loss"`, `"the only tool in the world"`, `"proves heat causes CKDu"`, `"night-heat debt"`, or any self-scores (`"9.5/10"`).
- **OSHA Acclimatization Rule:** New/returning workers perform their **real assigned task at normal intensity** for their capped duration, then move to **Teduh / Istirahat (Shade & Hydration)** — never "light work acclimatization."

## 3. Endpoints (`http://localhost:8000`)

### `GET /api/health`
```json
{ "status": "ok", "wbgt_model": "Liljegren et al. (2008) via lwbgt" }
```

### `GET /api/presets`
Returns an array of 2 presets (`demo_normal`, `demo_extreme_2025`), each with:
`{ "id", "label", "description", "site_name", "latitude", "longitude", "date", "shift_start_hour", "shift_end_hour", "tasks" }`

### `POST /api/compile`
**Request:**
```json
{
  "site_name": "Proyek Jalan Surabaya",
  "latitude": -7.2575,
  "longitude": 112.7521,
  "date": "2025-10-18",
  "use_cached_preset": "demo_extreme_2025",
  "shift_start_hour": 7,
  "shift_end_hour": 16,
  "tasks": [
    { "id": "t1", "name": "Pembesian (Rebar Tying)", "intensity": "heavy", "hours": 2, "movable": true, "original_start": 11 }
  ],
  "acclimatization": {
    "enabled": true,
    "worker_type": "new_hire",
    "day_number": 1,
    "count": 2,
    "assigned_task_name": "Pembesian (Rebar Tying)",
    "assigned_task_intensity": "heavy"
  }
}
```

**Response (`200 OK`):**
```json
{
  "meta": {
    "site_name": "Proyek Jalan Surabaya",
    "latitude": -7.2575,
    "longitude": 112.7521,
    "date": "2025-10-18",
    "data_source": "Open-Meteo Archive (Cached)",
    "wbgt_model": "Liljegren et al. (2008) via lwbgt",
    "disclaimer": "Estimated Outdoor WBGT from Open-Meteo weather data (Liljegren 2008) — not a KAN-calibrated K3 measurement (Permenaker No. 5/2018 Pasal 62 ayat (1))."
  },
  "hourly_weather": [
    { "hour": 7, "air_temp_c": 29.4, "rh_pct": 74.0, "wind_ms": 2.1, "solar_wm2": 210.0, "est_wbgt_c": 26.8 }
  ],
  "baseline_schedule": {
    "breach_hours": 4,
    "productive_hours": 7.0,
    "mandatory_rest_hours": 0.0,
    "blocks": [
      { "hour": 7, "task_id": "t4", "task_name": "Pengecekan & Rapih Alat (Teduh)", "intensity": "light", "work_minutes": 60, "rest_minutes": 0, "est_wbgt_c": 26.8, "max_allowed_work_pct": 100, "is_breach": false, "note": "" }
    ]
  },
  "optimized_schedule": {
    "feasible_all_tasks": false,
    "breaches_removed": 4,
    "remaining_breaches": 0,
    "productive_hours_retained": 5.5,
    "mandatory_rest_added_hours": 1.5,
    "unschedulable_hours": [
      { "task_name": "Angkut Material Manual", "intensity": "heavy", "hours_short": 1.5 }
    ],
    "blocks": [
      { "hour": 7, "task_id": "t1", "task_name": "Pembesian (Rebar Tying)", "intensity": "heavy", "work_minutes": 45, "rest_minutes": 15, "est_wbgt_c": 26.8, "max_allowed_work_pct": 75, "is_breach": false, "note": "Permenaker 50-75% band" }
    ]
  },
  "acclimatization_track": {
    "enabled": true,
    "worker_type": "new_hire",
    "day_number": 1,
    "count": 2,
    "guideline_source": "CDC/NIOSH Acclimatization Schedule (real task intensity, duration-capped -> shade/rest)",
    "cap_pct": 20,
    "active_work_hours": 1.4,
    "shade_rest_hours": 7.6,
    "blocks": [
      { "hour": 7, "activity": "Pembesian (Rebar Tying)", "mode": "real_task", "intensity": "heavy", "work_minutes": 45, "rest_minutes": 15, "est_wbgt_c": 26.8 },
      { "hour": 9, "activity": "Teduh / Istirahat (Shade & Hydration)", "mode": "shade_rest", "intensity": "rest", "work_minutes": 0, "rest_minutes": 60, "est_wbgt_c": 28.9 }
    ]
  },
  "lookahead_tomorrow": {
    "available": true,
    "date": "2025-10-19",
    "recommended_deferral_slots": ["07:00–09:00 (Est. WBGT 26.9°C)"]
  }
}
```
*(If `acclimatization.enabled` is false, return `"acclimatization_track": null`.)*