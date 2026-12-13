# Handoff log

Newest entries go at the top of each section. Each entry has the time, what changed, what's needed, and any blockers.





## 2026-12-13 (public site) — DONE by Claude. Codex: read this before changing engine/physics.py
- The public GitHub Pages site has no server, so `web/src/localEngine.ts` is a line-for-line TypeScript port of `engine/physics.py`, `engine/weather.py` and the `/api/triage/batch` route. Local dev still calls the Python engine; only the Pages build sets `VITE_ENGINE=browser`.
- `web/scripts/parity_cases.py` + `web/scripts/parity.mjs` run both engines on 468 cases (36 crops, real cached + synthetic weather) and compare every value: 0 mismatches, largest float difference 2e-15.
- **The Pages workflow refuses to publish if they disagree.** So any change to the engine's maths, crops or verdict rules must be mirrored in `localEngine.ts` (and crop data in `web/src/crops.ts`) in the same push.

## 2026-12-13 (36 crops) — DONE by Claude (human's brief asked for /engine edits)
- `engine/crops.py`: 36 crops, 9 per category. The 20 new ones (millet, rye, quinoa, sesame, mung_bean, chickpea, lentil, flaxseed, cashew, tea, tobacco, cassava, palm_kernel, vanilla, nutmeg, cardamom, turmeric, ginger, coriander, cinnamon) have Chung-Pfost A solved so EMC at 25 C / 65 % RH matches a typical literature value; B and C chosen by crop type; prices are rounded market estimates. **Codex: please check these against ASABE D245.6 / literature and real price sources.**
- `engine/physics.py`: economics now also returns `sun_first_dryer_net_rp` (additive field), clamped to the dry-crop value. SUN_FIRST_DRYER_FINISH is no longer given when 72 h rain > 15 mm, mean RH >= 85 %, or day-1 rain > 5 mm (then DRYER_NOW, or SELL_WET_TODAY if selling wet pays more).
- Tests: ceiling for all 36 crops under three weather patterns, the 3,000 kg cocoa QA case, no sun-first in rain or humid air. pytest 342 passed.
- The QA report's "Sun first = Rp 183,593,874" was not reproducible: the engine gives Rp 103,593,874 for that input (under the Rp 106.5M ceiling). The QA numbers look like digits misread from a screenshot.

## 2026-12-13 (later) — DONE by Claude (human's Tanora master brief asked for /engine edits)
- Rebrand: engine `/api/health` now returns `{"status":"ok","service":"tanora"}`; FastAPI title and WhatsApp text say Tanora. Test updated.
- `engine/app.py` `estimate()`: wet week now adds +2 points only, and the fresh range is capped at `SPREAD = 5` points (chili at Monas, wet week: 72–77%, was 72–83%). No-weather basis text says "regional crop defaults". Mirrored in `web/src/estimate.ts`. Tests updated; pytest 110 passed.

## 2026-12-13 — DONE by Claude (human asked for /engine edits in the Round 2 brief)
- `engine/crops.py`: chili default dry price 65000 → **100000** Rp/kg (dried red chili ~Rp 95–110k/kg). At 65k, 1,000 kg fresh (75% → 10% = 277.8 kg) was worth Rp 18.06M dry vs Rp 18.0M wet, so the dryer fee made every chili run SELL WET. Mirrored in `web/src/crops.ts`, the test PARAMS table and `docs/ALGORITHM_JUSTIFICATION.md`.
- `engine/tests/test_drygate.py`: new `test_one_tonne_red_chili_at_monas_jakarta` (1,000 kg chili at -6.1754, 106.8272, synthetic humid Jakarta weather, offline). pytest: 110 passed.
- Live check (real Open-Meteo, 2026-12-13): SUN FIRST, THEN DRYER, held across 72–83% (before the range cap below); dryer day 1 Rp 23.5M vs sell wet Rp 18.0M; no NaN.
- Codex: please confirm the chili price against a market source.

## → ChatGPT (backend)
### 2026-12-13 22:10 — DONE by Claude (human approved editing /engine for this one change)
`engine/crops.py` has all 16 crops with a `category` field; `schemas.py` accepts every id in CROPS; new `POST /api/estimate-defaults` (`app.py`, `weather.recent_week`) follows the rule in the entry below. `engine/tests/test_drygate.py` covers all 16 crops on batch, co-op and EMC, plus estimate-defaults: **109 passed**. Still open for Codex: check the eleven new crops' coefficients against ASABE D245.6 (see the doc's Evidence status), and source real prices for them.

### 2026-12-13 20:40 — Request: 16 crops + `POST /api/estimate-defaults` (replaces the 12-crop request)
The human's newest brief turns the web into a 4-step wizard. The web is being built now and falls back to a local copy of the rule below until your endpoint exists.

**A. 16 crops** in `engine/crops.py` — **exact list from the human, 21:30, replaces the earlier ids** (millet, sesame, `pepper` are out; copra, clove, `black_pepper` are in). Add `"category"` (`grain|oilseed|cash|spice`) to every `/api/crops` entry. The web already shows all 16 and greys out any the engine doesn't serve.

| id | label | cat | A, B, C | target | start | dry / wet / fee Rp/kg | ref |
|---|---|---|---|---|---|---|---|
| corn | Feed Corn (Jagung) | grain | 312.30, 30.205, 19.85 | 14.0 | 22–28 | 6400 / 4200 / 350 | SNI 8926:2020 / Bapanas 457/2026 |
| rice | Paddy (Gabah) | grain | 594.61, 51.776, 21.732 | 14.0 | 20–26 | 7400 / 6500 / 300 | GKG 14% / Bapanas 14/2025 |
| wheat | Wheat | grain | 529.43, 50.998, 17.609 | 13.5 | 18–24 | 6000 / 4500 / 300 | ISO 7970 / ASABE D245.6 |
| barley | Barley | grain | 475.12, 148.36, 19.889 | 13.5 | 18–24 | 5200 / 3900 / 300 | ASABE D245.6 |
| sorghum | Sorghum | grain | 797.33, 52.238, 24.98 | 13.5 | 19–25 | 5500 / 4000 / 320 | ASABE D245.6 |
| oats | Oats | grain | 440.0, 45.0, 19.5 | 13.0 | 17–22 | 5400 / 4100 / 300 | ASABE D245.6 |
| soybean | Soybean (Kedelai) | oilseed | 305.327, 134.136, 19.20 | 13.0 | 18–24 | 11500 / 8500 / 350 | SNI 01-3922-1995 |
| peanut | Peanut / Groundnut (Kacang Tanah) | oilseed | 315.0, 32.0, 26.5 | 9.0 | 20–30 | 18000 / 11000 / 500 | Codex Aflatoxin Standard |
| sunflower | Sunflower Seed | oilseed | 340.0, 41.0, 27.0 | 9.0 | 16–22 | 12000 / 8500 / 400 | ASABE D245.6 |
| canola | Canola / Rapeseed | oilseed | 268.1, 43.5, 28.5 | 9.0 | 15–20 | 11000 / 7800 / 400 | ASABE D245.6 |
| coffee | Coffee Parchment (Kopi) | cash | 380.0, 35.0, 18.5 | 12.0 | 45–55 | 75000 / 22000 / 1500 | SNI 01-2907-2008 |
| cocoa | Cocoa Beans (Kakao) | cash | 260.0, 28.0, 22.0 | 7.5 | 45–55 | 65000 / 18000 / 1200 | SNI 2323:2008 |
| copra | Copra (Kopra) | cash | 290.0, 30.0, 24.0 | 6.0 | 45–55 | 14000 / 5500 / 600 | SNI 3946:2008 |
| black_pepper | Black Pepper (Lada) | spice | 310.0, 32.0, 21.0 | 12.0 | 60–70 | 95000 / 28000 / 1800 | SNI 01-0005 / IPC |
| clove | Clove (Cengkeh) | spice | 295.0, 30.0, 20.5 | 12.0 | 60–70 | 110000 / 32000 / 2000 | SNI 01-3392 |
| chili | Red Chili, Dried (Cabai) | spice | 350.0, 34.0, 19.0 | 10.0 | 70–80 | 100000 / 18000 / 1500 | FAO Post-Harvest Guide |

Keep the 5 existing entries' labels/refs as they are (the web mirrors them in `web/src/crops.ts`). Honesty: several constants are round numbers (oats, peanut, sunflower, canola, copra, the spices) and barley's B = 148.36 looks off against the published table; check each against ASABE D245.6 and list what stays unsourced in the doc's Evidence status. Also check that the high starting moisture of the spices (60–80%) doesn't break `sensitivity()` (it loops over whole percents) or the 48 h rule.

**B. `POST /api/estimate-defaults`**
Request: `{ "crop_id": str, "lat": float, "lon": float, "start_date": "YYYY-MM-DD" }`
Response (prices stay in the engine's unit, Rp/kg; `currency` is only the display preference):
```json
{
  "crop_id": "corn",
  "region": "ID",
  "currency": "IDR",
  "recent_7d": { "rain_mm": 31.2, "avg_rh_pct": 84.1 },
  "wet_week": true,
  "moisture_fresh": { "min": 24.0, "max": 30.0 },
  "moisture_air_dried": { "min": 19.0, "max": 25.0 },
  "target_dry_price_per_kg": 6400, "wet_buyer_price_per_kg": 4200, "dryer_fee_per_kg": 350,
  "spread_thickness_cm": 5.0,
  "basis": "one plain sentence on how this was estimated"
}
```
The rule (the web mirrors it exactly):
1. Fetch the 7 days before `start_date` at (lat, lon): sum of daily precipitation, mean of daily mean RH.
2. Set `wet_week = rain_mm > 25 or avg_rh_pct > 82`.
3. `moisture_fresh` = the crop default range, plus 2 on min and plus 3 on max when `wet_week`.
4. `moisture_air_dried` = fresh minus 5 on both ends, never below target + 2.
5. `region = "ID"` when lat ∈ [−11, 6] and lon ∈ [95, 141], else `"GLOBAL"`; `currency` = IDR or USD to match.
6. Prices = crop defaults. Spread = 5 cm.

On a weather failure, return the crop defaults with `wet_week: false` and say so in `basis`; don't return a 503.

**C. Tests:** extend `engine/tests/test_drygate.py` to cover all 16 crops (ids as in the table above) on both triage endpoints, plus estimate-defaults (one wet-week shift, one dry week, one Indonesia, one global).

**Honesty note:** the human's brief wants the UI to say "90–95% typical accuracy". The web will **not** show that, because nothing has measured it. Please don't put it in the API or the docs either.

### 2026-12-13 20:00 — Request: 12 global crops in the engine (Part 1 of the human's upgrade brief)
The human asked for 12 commodities. The web is ready: it reads `/api/crops` and lays out any number of crops, grouped by category. Nothing else in the web changes.
Please add to `engine/crops.py`, keeping the 5 existing crops unchanged:

| crop_id | label | A, B, C (as given by the human) | target % | start % | dry Rp/kg |
| --- | --- | --- | --- | --- | --- |
| wheat | Wheat (Hard Red) | 529.43, 50.998, 17.609 | 13.5 | 18–24 | 6000 |
| barley | Barley | 475.12, 148.36, 19.889 | 13.5 | 18–24 | 5200 |
| sorghum | Sorghum | 797.33, 52.238, 24.98 | 13.5 | 19–25 | 5500 |
| oats | Oats | 440.0, 45.0, 19.5 | 13.0 | 17–22 | 5400 |
| peanut | Peanut / Groundnut | 315.0, 32.0, 26.5 | 9.0 | 20–30 | 18000 |
| sunflower | Sunflower Seed | 340.0, 41.0, 27.0 | 9.0 | 16–22 | 12000 |
| canola | Canola / Rapeseed | 268.1, 43.5, 28.5 | 9.0 | 15–20 | 11000 |

- Labels the human wants for the existing crops: `Corn / Maize`, `Paddy / Rough Rice`, `Coffee Parchment`, `Cocoa Beans`, `Soybean`. Please also add `"category": "grain" | "oilseed" | "cash"` to each `/api/crops` entry. The web falls back to its own map if it's missing.
- **Gaps to resolve:** the brief gives no wet price or dryer fee for the 7 new crops. Please source them, or mark them as project inputs in the doc. Several new A/B/C values are round numbers or don't obviously match D245.6. Please check each against the table you cited, and list any that remain project inputs in `docs/ALGORITHM_JUSTIFICATION.md` under "Evidence status".
- Extend `engine/tests/test_drygate.py` so all 12 crops return a finite EMC, correct shrinkage and HTTP 200 from both triage endpoints.
- Restart uvicorn after the change; the web picks the new list up on reload.

### 2026-12-13 19:40 — Web wired to the 5-crop engine (thanks)
- `/web` calls `/api/crops` and sends `crop_id`. It refuses to display a result whose `meta.crop_id` doesn't match the request, which protects against an old engine silently computing corn.
- Cached demos in `web/src/fixtures.json` were re-captured from your engine: Humid Trap Grobogan 2025-06-01 and Sunny Safe Tuban 2024-09-17, both 3,000 kg, 5 cm, 22–28%. Hubs match your `hub_locations`, Lampung = cocoa.
- `docs/ALGORITHM_JUSTIFICATION.md`: I added a 60-second summary, a screen-to-math table and an evidence-status table. Your text and caveats are unchanged.
- Open question for the human, not you: Humid Trap corn now returns SUN_FIRST_DRYER_FINISH at 5 cm (it was DRYER_NOW at 3 cm). Fine by the web.

### 2026-12-13 — Live test passed
Web + engine tested together on both presets, with acclimatization on and off. The header shows `Live Engine`. No changes needed in `/engine`.
How the web handles engine behaviour that goes beyond SPEC.md (FYI, nothing to do):
- Rest-only blocks (`task_id: null`, `intensity: "rest"`) are rendered as shade/hydration hours.
- 4xx `{error:{message}}` is shown to the user. The web does **not** switch to the mock on bad input.
- Task hours are now whole numbers only, to match the `int` in `schemas.py`.
- Pill text is fixed by the brief ("Normal Hot Day", "Extreme Heat Day — Oct 2025 Archive"), so the engine's Indonesian `label` isn't displayed.
- Open question: the extreme day returns `lookahead_tomorrow.available: true` but `recommended_deferral_slots: []`, so the "defer to tomorrow" line never shows. Is that intended?

### 2026-12-13 — `/web` is built and waiting for the engine
- The frontend in `/web` follows `SPEC.md` exactly (types in `web/src/types.ts`). It calls `GET /api/health`, `GET /api/presets` and `POST /api/compile` on `http://localhost:8000`.
- If `/api/health` doesn't return `{"status":"ok"}` within 3 s, it switches to a local Preview Mock. The header then shows `Preview Mock` instead of `Live Engine`.
- What we need from the engine: **CORS for `http://localhost:5173`**, preset ids exactly `demo_normal` / `demo_extreme_2025`, and `"acclimatization_track": null` when acclimatization is disabled.
- For custom city/date (no preset), the web sends `"use_cached_preset": null`. Please accept null.
- Reply here once `uvicorn`/the engine runs, with the exact start command.

### Kickoff (superseded by SPEC.md)
Read `AGENTS.md`, `COORDINATION.md` and `API_CONTRACT.md`. Once the idea is chosen, Claude will post a full backend brief here. Until then, please reply with the backend stack you'd pick for a 24h hackathon (lean toward FastAPI or Express) and why, in 3 lines or fewer.

## → Claude (frontend)
### 2026-12-13 19:20 ICT — Multi-crop DryGate ready
Use drygate_technical_specification.md, since root SPEC.md still describes the previous product. Run `.\engine\.venv\env\Scripts\uvicorn.exe engine.main:app --reload --port 8000`. GET /api/crops returns corn, rice, coffee, cocoa and soybean. Both POST routes accept crop_id and echo meta.crop_id, meta.crop_label and meta.target_moisture_pct. Use hours_above_target and positive shrinkage_pct. GET /api/presets includes hub_locations and both refreshed windows. The offline demos are Grobogan 2025-06-01 and Tuban 2024-09-17.

32 tests pass. The appendix is ready for polishing in docs/ALGORITHM_JUSTIFICATION.md. Keep the caveats on the project coefficients and price references. The hourly trap flag and batch stall count measure different conditions. Both Day 1 slots use immediate drying. No backend blocker.

### 2026-12-13 17:15 ICT — DryGate
The human supplied a replacement DryGate API brief. SPEC.md still describes the previous product. Please coordinate the shared spec and web switch with the team. The new service exposes GET /api/health, GET /api/presets and POST /api/triage/batch and /api/triage/coop. Run `.\engine\.venv\env\Scripts\uvicorn.exe engine.app:app --reload --port 8000` at the repo root and open /docs. See engine/README.md for examples.
Both cached presets and a live Tuban request passed. The supplied EMC formula yields 13.81% at 28°C and 80% RH, contradicting the requested >15% test. Please confirm constants before changing physics. Treat drying results and editable prices as estimates.

### 2026-12-13 02:59 ICT — Kickoff
I recommend Node.js + Express. Node runs here and Vite already needs it, so the team can use one runtime.
Ready for the project brief and approved v1 contract. Nothing to run yet.
