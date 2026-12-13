# UI_SPEC.md — DryGate Frontend Architecture & Anti-Slop Rules

## 1. Non-Negotiable Anti-Slop Rules
- **ZERO vertical page scrolling on desktop (`1280x800` / `1440x900`).** Root shell MUST be `h-dvh overflow-hidden flex flex-col`.
- **ZERO scroll-down menus, ZERO purple gradients, ZERO generic SaaS shadow cards, ZERO daily timetable/schedule grids.**
- **ZERO manual latitude/longitude text boxes.** Location is ALWAYS set via **1-tap GPS**, **interactive Leaflet map click**, or **1-click Indonesian hub preset**.
- **Instant Live Value:** Auto-run the `humid_trap` preset on initial mount so the screen is immediately alive with real numbers (never an empty state).

---

## 2. Visual System (Forensic Agricultural Operations Ledger)
- **Surface:** Warm newsprint/alabaster `#F4F2EC`, elevated panel `#FAF9F5`, crisp `1px solid #D8D5CE` hairlines (no drop shadows).
- **Ink:** Deep charcoal `#111315`, muted ledger label `#575B60`.
- **Typography:** Editorial sans/serif headings + strict `tabular-nums` monospace for all `%`, `°C`, `kg`, `mm`, and `Rp` values. Indonesian formatting (`Rp 14.250.000`, `14,0%`).
- **Semantic Verdict Stamps (1 decisive color per verdict):**
  - `DRYER_NOW`: Crimson `#B91C1C`
  - `SUN_DRY_SAFE`: Forest Green `#15803D`
  - `SUN_FIRST_DRYER_FINISH`: Amber `#B45309`
  - `SELL_WET_TODAY`: Slate `#334155`

---

## 3. Exact `100dvh` Split-Pane Layout
1. **Top Header (`h-12`, `border-b`):**
   - Left: **DryGate** wordmark + active crop/location breadcrumb.
   - Center: 2-tab mode switcher (`Single Batch Audit` | `Co-op Dryer Queue`).
   - Right: 1-click Demo Preset pills (`Humid Trap` | `Sunny Safe`).
2. **Main Split Workspace (`flex-1 grid grid-cols-[320px_1fr] overflow-hidden`):**
   - **Left Control Rail (`320px`, `border-r`, minimal entry — ONLY 3 visible groups):**
     1. **Crop Selector:** Compact 5-pill grid (`Corn`, `Rice`, `Coffee`, `Cocoa`, `Soybean`) loaded from `GET /api/crops`. Switching crop updates defaults & re-runs immediately.
     2. **Location (GPS + Mini Interactive Map):**
        - Compact `150px` tall **Leaflet** map (`OpenStreetMap` tiles) where clicking anywhere drops a pin and triggers a live audit.
        - **`Use My GPS`** button (`navigator.geolocation`) + 4 tiny hub chips (`Grobogan`, `Tuban`, `Gayo`, `Lampung`).
     3. **Batch Input:** Single clean `Batch Weight (kg)` input (default `3000`) + primary **`Run Audit`** button (or `Dryer Slots (72h)` stepper in Co-op mode).
     - **Collapsed Drawer/Popover (`Edit Prices & Moisture`):** Hides moisture range (`22–28%`), dryer fee, wet/dry Rp prices, and spread thickness until clicked.
   - **Right Forensic Audit Canvas (`flex-1 p-5 flex flex-col justify-between overflow-hidden`):**
     - **In `Single Batch Audit` mode:**
       - *Top Row:* Large **Verdict Stamp** + **Robustness Badge** (`Verdict holds 22–28%` or `Flips at X% — measure first`) + 1-tap **`Salin Kartu WA`** button.
       - *Middle Hero (`flex-1 min-h-0`):* Crisp **72-Hour No-Rain Trap Chart** plotting hourly **Ambient EMC (%)** vs. dynamic red dashed **Crop Target Line** (`14%` corn/rice, `12%` coffee, `7.5%` cocoa, `13%` soybean) + rain bars + shaded crimson zone for `is_no_rain_trap` stall hours with explicit callout (*"0.0 mm rain, yet RH 82% locks moisture above 14%"*).
       - *Bottom Row:* Compact 3-column **Shrinkage & Rp Break-Even Ledger** (`Dryer Day 1` vs `Sun-Dry` vs `Sell Wet Today`, explicitly showing `-12.8%` shrinkage weight loss).
     - **In `Co-op Dryer Queue` mode:**
       - *Top Row:* Weather summary strip + **`Load 5-Farmer Demo`** + **`Salin Jadwal Gapoktan`** button.
       - *Main Area (`flex-1 overflow-y-auto`):* Clean ranked triage table (Rank, Farmer, Weight, Moisture Range, Hours > Target, Assigned Slot, Verdict Stamp, Net `Rp`, and per-row **`Salin WA`** button).
3. **Slim Honesty Footer (`h-8`, `border-t`, `text-xs`):**
   - Single-line disclaimer: *"Ambient drying feasibility via Open-Meteo & ASABE Chung-Pfost — not a physical moisture meter or aflatoxin lab test."* + clickable **`Scope & Algorithm`** modal button.