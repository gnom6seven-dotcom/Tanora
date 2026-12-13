# SPEC.md — DryGate (Multi-Crop Post-Harvest Drying Triage)

## 1. Product Definition
DryGate is a zero-hardware, thermodynamic post-harvest drying triage and break-even auditor for Indonesian agricultural co-ops (Gapoktan) and farmers.
- **Primary Wedge:** Indonesian Feed Corn (SNI 8926:2020, Bapanas Circular No. 457/2026).
- **Multi-Crop Support:** Corn (`corn`), Paddy/Rough Rice (`rice`), Coffee Parchment (`coffee`), Cocoa Beans (`cocoa`), Soybean (`soybean`).
- **Core Mechanic:** Given a location (GPS/map/preset), crop, and batch size, DryGate computes hourly ambient Equilibrium Moisture Content (EMC) from free Open-Meteo weather data, exposes the **"No-Rain Humid Trap"**, runs moisture-range sensitivity, calculates exact dry-matter shrinkage and Rupiah net revenue, and allocates scarce co-op dryer slots.

---

## 2. Multi-Crop Constants & Price Ladders (`/engine/crops.py`)

Every crop MUST use these exact constants and editable default prices:

| `crop_id` | Label | ASABE / Lit. Chung-Pfost `(A, B, C)` | Safe Target (`%` wb) | Default Start Range (`%`) | Default Dry Price (`Rp/kg`) | Default Wet Price (`Rp/kg`) | Default Dryer Fee (`Rp/kg` wet) | Standard Ref |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `corn` | Feed Corn (Jagung) | `A=312.30, B=30.205, C=19.85` | `14.0` | `22–28` | `6400` | `4200` | `350` | SNI 8926:2020 / Bapanas 457/2026 |
| `rice` | Paddy (Gabah) | `A=594.61, B=51.776, C=21.732` | `14.0` | `20–26` | `7400` | `6500` | `300` | GKG 14% / Bapanas 14/2025 |
| `coffee` | Coffee Parchment (Kopi) | `A=380.0, B=35.0, C=18.5` | `12.0` | `45–55` | `75000` | `22000` | `1500` | SNI 01-2907-2008 |
| `cocoa` | Cocoa Beans (Kakao) | `A=260.0, B=28.0, C=22.0` | `7.5` | `45–55` | `65000` | `18000` | `1200` | SNI 2323:2008 |
| `soybean` | Soybean (Kedelai) | `A=305.327, B=134.136, C=19.20` | `13.0` | `18–24` | `11500` | `8500` | `350` | SNI 01-3922-1995 |

---

## 3. Deterministic Physics & Economics Engine (`/engine/physics.py`)

### 3.1 Modified Chung-Pfost EMC (Thermodynamic Floor)
For each hour $t$ with air temperature $T$ ($^\circ\text{C}$) and relative humidity $RH \in [0.05, 0.99]$:
$$EMC_{db}(t) = -\frac{1}{C} \ln\left(\frac{-(T + B)\ln(RH)}{A}\right)$$
$$EMC_{wb}(t) = \frac{100 \cdot EMC_{db}(t)}{1 + EMC_{db}(t)}$$
- Clamp $RH$ to `[0.05, 0.99]` to prevent domain errors.
- $EMC_{wb}(t)$ is the **exact physical moisture floor** ambient air allows at hour $t$.

### 3.2 Conservative Ambient Open-Air Drying Step
- **RULE:** Do NOT use 60°C oven-calibrated Page constants for open-air sun drying.
- Initialize $M(0) = M_{\text{start}}$. For each hour $t \in [0..71]$:
  - If `precipitation_mm > 0.2`: drying pauses; slight re-wetting `+0.15%` (capped at `M_start + 2%`).
  - Else if `EMC_wb(t) >= M(t)`: drying stalls (`no_rain_stall_hours += 1` if `M(t) > target_moisture_pct`).
  - Else: moisture steps toward `EMC_wb(t)` scaled by `shortwave_radiation` (`W/m²`), `wind_speed_10m` (`km/h`), and `spread_thickness_cm` (default `5 cm`; thicker layers dry slower).
- Flag `is_no_rain_trap = True` for any hour where `precipitation_mm < 0.2` AND `EMC_wb(t) > target_moisture_pct`.
- Track `hours_above_target` (hours where `est_moisture_pct > target_moisture_pct`).

### 3.3 Moisture-Range Sensitivity Check
- Run the simulation across `range(int(start_moisture_min), int(start_moisture_max) + 1)`.
- If all starting moistures produce the same verdict:
  - `status = "HOLDS_ACROSS_RANGE"`
  - `flip_moisture_pct = None`
  - `summary_text = "Verdict holds across {min}–{max}% moisture"`
- If the verdict changes at some moisture $M_{\text{flip}}$:
  - `status = "FLIPS_AT_THRESHOLD"`
  - `flip_moisture_pct = M_flip`
  - `summary_text = "Verdict flips to {verdict} at >= {M_flip}% — measure with meter first"`

### 3.4 Exact Dry-Matter Shrinkage & Net Revenue
$$\text{dry\_weight\_kg} = \text{wet\_weight\_kg} \times \frac{100 - M_{\text{start}}}{100 - M_{\text{target}}}$$
$$\text{shrinkage\_pct} = 100 \times \left(1 - \frac{\text{dry\_weight\_kg}}{\text{wet\_weight\_kg}}\right)$$
*(Sanity check: 1,000 kg corn from 25% to 14% = `872.1 kg`, shrinkage = `12.8%`.)*
- `dryer_net_rp = int(dry_weight_kg * target_dry_price_per_kg - wet_weight_kg * dryer_fee_per_kg)`
- `sell_wet_net_rp = int(wet_weight_kg * wet_buyer_price_per_kg)`
- `sun_dry_net_rp`:
  - If reaches `target_moisture_pct` within 48h: `int(dry_weight_kg * target_dry_price_per_kg)`
  - Else (stuck above target past 48h elevated mold-risk threshold): apply explicit quality downgrade/rejection penalty (`0.82` of dry price or wet-grade fallback, clearly itemized).

### 3.5 Four Verdicts
1. `SUN_DRY_SAFE`: reaches `<= target_moisture_pct` within 48h.
2. `SUN_FIRST_DRYER_FINISH`: drops >=3% in sun but stalls above target; sun-drying first cuts dryer load/fuel.
3. `DRYER_NOW`: humid no-rain trap or rain keeps batch > target past 48h, and `dryer_net_rp >= sell_wet_net_rp`.
4. `SELL_WET_TODAY`: drying is unprofitable or no dryer slot available in time vs. `sell_wet_net_rp`.

### 3.6 Co-op Dryer Queue Allocator
- Rank batches by risk score: `risk = (hours_above_target * 2.0) + (start_moisture_mid - target_moisture_pct) * 3.0 + (wet_weight_kg / 1000.0) * 5.0`.
- Assign top `dryer_slots_72h` batches to `Slot 1: Day 1 AM`, `Slot 2: Day 1 PM`, etc.
- Remaining batches receive `SUN_DRY_SAFE`, `SUN_FIRST_DRYER_FINISH`, or `SELL_WET_TODAY`.

---

## 4. Open-Meteo Data & Offline Preset Cache (`/engine/data/presets_cache.json`)
- Query `https://archive-api.open-meteo.com/v1/archive` (for historical demo dates) and `https://api.open-meteo.com/v1/forecast` (for live GPS/map clicks).
- Pre-fetch and cache TWO verified 72-hour real archived windows in `/engine/data/presets_cache.json`:
  1. `humid_trap`: Grobogan, Central Java (`-7.03, 110.92`) — real harvest date with `<2 mm/day` rain where Corn EMC stays `>14%` for >40 hours.
  2. `sunny_safe`: Tuban, East Java (`-6.90, 112.06`) — real dry sunny harvest date where Corn dries to `<=14%` within 36 hours.

---

## 5. Exact API Contract (FastAPI on `http://localhost:8000`, CORS `*`)

- `GET /api/health` -> `{"status": "ok", "service": "drygate"}`
- `GET /api/crops` -> `{"crops": [ { "crop_id": str, "label": str, "target_moisture_pct": float, "default_moisture_min": float, "default_moisture_max": float, "default_dry_price_per_kg": int, "default_wet_price_per_kg": int, "default_dryer_fee_per_kg": int, "standard_ref": str } ]}`
- `GET /api/presets` -> `{"single_presets": [ { "id": str, "label": str, "crop_id": str, "lat": float, "lon": float, "location_name": str, "start_date": str, "description": str } ], "hub_locations": [ { "id": str, "name": str, "lat": float, "lon": float, "default_crop": str } ], "coop_demo_preset": { "lat": float, "lon": float, "location_name": str, "start_date": str, "crop_id": "corn", "dryer_slots_72h": 2, "batches": [ { "farmer_name": str, "wet_weight_kg": float, "start_moisture_min": float, "start_moisture_max": float, "spread_thickness_cm": float } ] } }`
- `POST /api/triage/batch`
  - Request: `{ "crop_id": str, "lat": float, "lon": float, "location_name": str, "start_date": str, "wet_weight_kg": float, "start_moisture_min": float, "start_moisture_max": float, "spread_thickness_cm": float, "dryer_fee_per_kg": float, "wet_buyer_price_per_kg": float, "target_dry_price_per_kg": float }`
  - Response: `{ "meta": { "crop_id": str, "crop_label": str, "target_moisture_pct": float, "location_name": str, "start_date": str, "data_source": str }, "verdict": str, "robustness": { "status": str, "flip_moisture_pct": float|null, "summary_text": str }, "metrics": { "hours_above_target": int, "no_rain_stall_hours": int, "min_emc_72h": float, "avg_rh_72h": float, "total_rain_72h_mm": float, "shrinkage_pct": float, "dry_weight_kg": float }, "economics": { "sun_dry_net_rp": int, "dryer_net_rp": int, "sell_wet_net_rp": int, "best_option": str, "rupiah_saved_vs_gamble": int }, "hourly_series": [ { "timestamp": str, "temp_c": float, "rh_pct": float, "rain_mm": float, "emc_pct": float, "est_moisture_pct": float, "is_no_rain_trap": bool } ], "whatsapp_text_id": str }`
- `POST /api/triage/coop`
  - Request: `{ "crop_id": str, "lat": float, "lon": float, "location_name": str, "start_date": str, "dryer_slots_72h": int, "dryer_fee_per_kg": float, "wet_buyer_price_per_kg": float, "target_dry_price_per_kg": float, "batches": [ { "farmer_name": str, "wet_weight_kg": float, "start_moisture_min": float, "start_moisture_max": float, "spread_thickness_cm": float } ] }`
  - Response: `{ "meta": {...}, "weather_summary": { "avg_rh_72h": float, "total_rain_72h_mm": float, "no_rain_stall_hours": int }, "queue": [ { "rank": int, "farmer_name": str, "wet_weight_kg": float, "moisture_range": str, "assigned_slot": str|null, "verdict": str, "hours_above_target": int, "net_revenue_rp": int, "reason_id": str, "whatsapp_text_id": str } ], "coop_whatsapp_summary_id": str }`

---

## 6. Technical Justification Document (`/docs/ALGORITHM_JUSTIFICATION.md`)
Codex generates the initial factual markdown; Claude polishes it into a judge-ready technical appendix covering:
1. Modified Chung-Pfost equation & 5-crop ASABE/SNI constant table.
2. Dry-matter shrinkage math & Bapanas 457/2026 / 14/2025 pricing.
3. Why conservative ambient stepping is used instead of 60°C oven Page constants.
4. Moisture-range sensitivity sweep & Co-op risk-ranking formula.
5. Explicit "What This Doesn't Do" epistemic boundaries & 5 Judge Q&A defenses.