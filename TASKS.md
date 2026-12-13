# Task board — JadwalTeduh

Status: `todo` · `doing` · `done` · `blocked`. Owner: `C` (Claude, `/web`), `G` (Codex/ChatGPT, `/engine` `/data` `/tests`), `H` (human).

## Now
| # | Task | Owner | Status | Notes |
|---|---|---|---|---|
| 5 | Engine serves `/api/health`, `/api/presets`, `/api/compile` on :8000 per `SPEC.md` | G | doing | CORS must allow `http://localhost:5173` |
| 7 | Answer: empty `recommended_deferral_slots` on the extreme day, intended? | G | todo | See HANDOFF |
| 8 | Demo script + rehearsal | H | todo | |

## Later
- Code-split recharts (build warns the bundle is 640 kB; harmless for the demo)

## Done
| 1 | Idea: JadwalTeduh | H | done | |
| 2 | Freeze contract (`SPEC.md`) | H | done | |
| 3 | `/web` built: 8 components, PWA manifest, mock fallback, `npm run build` clean | C | done | Checked at 375 px on both presets |
| 6 | Live test web + engine, both presets | C | done | Error banner for 4xx; whole-hour tasks |
