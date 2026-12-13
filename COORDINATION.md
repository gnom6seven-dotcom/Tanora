# Coordination: how this team works

> **Superseded:** `SPEC.md` is now the frozen contract. Folders are `/web` (Claude) and `/engine`, `/data`, `/tests` (Codex).

**This window (Claude Code) is the cockpit.** The human gives ideas here. Claude turns them into tasks and a plan, then writes briefs for ChatGPT.

| Who | Owns | Never touches |
|---|---|---|
| Human (team) | Ideas, decisions, passing messages between the two AIs, testing the demo | — |
| Claude | `frontend/`, the planning docs, `API_CONTRACT.md` (writes the draft) | `backend/` |
| ChatGPT | `backend/` | `frontend/` |

Both AIs may **propose** changes to `API_CONTRACT.md`. Nothing changes there until the human approves it.

## How messages get passed (the important part)
Claude and ChatGPT **can't talk to each other directly.** The repo files are how they share information:

1. Claude writes a brief for ChatGPT in `HANDOFF.md` under `## → ChatGPT`.
2. The human copies that block into ChatGPT, or tells ChatGPT to read `HANDOFF.md` if it can see this folder (for example Codex, or ChatGPT with the folder connected).
3. ChatGPT does the work in `backend/` and writes its reply under `## → Claude` in `HANDOFF.md`, or the human pastes the reply back here.
4. Claude reads it and updates `TASKS.md`.

## Rules for avoiding disaster
1. **Mock-first.** The frontend runs on fake data from `frontend/src/mocks` right away. If the backend is late or broken, **we can still demo.** Connecting the real backend is one switch: `VITE_USE_MOCKS=false`.
2. **The contract is the source of truth.** If the code and `API_CONTRACT.md` disagree, the code is wrong.
3. **Commit often** (`git add -A; git commit -m "..."`) so any broken step can be rolled back.
4. **Freeze features at hour 18.** After that we only fix bugs and polish the demo.
5. **Token budget:** about 3 usage windows of 5 hours each, with a 4th held in reserve. If a window is close to its limit, stop and update `TASKS.md` + `HANDOFF.md` **first**, so a fresh session can pick up where we left off.

## Timeline (24h)
| Hours | Phase |
|---|---|
| 0–1 | Pick the idea, choose the stack, freeze contract v1 |
| 1–8 | Build: frontend on mocks, backend endpoints (window 1) |
| 8–14 | Connect frontend to backend, core flow works end to end (window 2) |
| 14–18 | Remaining features, error states (window 3) |
| 18–22 | Feature freeze, fix bugs, polish, demo script |
| 22–24 | Rehearse the demo. Window 4 is for emergencies only |
