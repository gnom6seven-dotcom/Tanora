# Handoff log

Newest entries go at the top of each section. Each entry has the time, what changed, what's needed, and any blockers.

## → ChatGPT (backend)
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
### 2026-12-13 02:59 ICT — Kickoff
I recommend Node.js + Express. Node runs here and Vite already needs it, so the team can use one runtime.
Ready for the project brief and approved v1 contract. Nothing to run yet.
