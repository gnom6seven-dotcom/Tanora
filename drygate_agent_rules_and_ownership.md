# AGENTS.md — DryGate Build Rules & Ownership

## 1. Strict Folder Ownership
- **Codex / GPT owns:** `/engine/**` and initial draft of `/docs/ALGORITHM_JUSTIFICATION.md`.
- **Claude Code owns:** `/web/**` and polishing `/docs/ALGORITHM_JUSTIFICATION.md`.
- **Shared Contract:** Both agents MUST strictly follow `SPEC.md` and `UI_SPEC.md`. Do NOT rename JSON fields or invent unrequested features.

## 2. Environment Rules (Windows PowerShell 5.1)
- NEVER chain commands with `&&` in PowerShell 5.1. Use `;` or run commands on separate lines.
- Backend runs on `http://localhost:8000` (`uvicorn engine.main:app --reload --port 8000` or from `/engine`).
- Frontend runs on `http://localhost:5173` (`npm run dev` inside `/web`).

## 3. Mandatory Verification Gates Before Finishing
- **Backend (Codex):**
  1. `/engine/data/presets_cache.json` contains real archived Open-Meteo data (no fabricated weather).
  2. `pytest engine/tests/test_drygate.py` passes 100% (testing all 5 crops, Chung-Pfost EMC, exact shrinkage math, and both triage endpoints).
- **Frontend (Claude):**
  1. `leaflet` map + GPS button work cleanly with zero manual lat/lon inputs.
  2. Layout fits cleanly inside `100dvh` (`1280x800` / `1440x900`) with zero vertical page scroll.
  3. `npm run build` inside `/web` succeeds with 0 TypeScript/Vite errors.