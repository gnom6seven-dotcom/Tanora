# Task board — JadwalTeduh

Status: `todo` · `doing` · `done` · `blocked`. Owner: `C` (Claude, `/web`), `G` (Codex/ChatGPT, `/engine` `/data` `/tests`), `H` (human).

## Now
| # | Task | Owner | Status | Notes |
|---|---|---|---|---|
| 5 | Engine serves `/api/health`, `/api/presets`, `/api/compile` on :8000 per `SPEC.md` | G | doing | CORS must allow `http://localhost:5173` |
| 6 | Live test: web against the running engine, pill shows `Live Engine` | C+H | todo | Run both, then load both presets |
| 7 | Check the engine's preset `label`s match the pills | G | todo | Web expects ids `demo_normal`, `demo_extreme_2025` |
| 8 | Demo script + rehearsal | H | todo | |

## Later
- Code-split recharts (build warns the bundle is 640 kB; harmless for the demo)

## Done
| 1 | Idea: JadwalTeduh | H | done | |
| 2 | Freeze contract (`SPEC.md`) | H | done | |
| 3 | `/web` built: 8 components, PWA manifest, mock fallback, `npm run build` clean | C | done | Checked at 375 px on both presets |
