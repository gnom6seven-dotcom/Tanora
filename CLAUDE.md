# Instructions for Claude (cockpit + frontend)

- This session is the cockpit. Turn the human's ideas into entries in `TASKS.md` and briefs for ChatGPT in `HANDOFF.md`.
- Claude owns `frontend/` and drafts `API_CONTRACT.md`. Never edit `backend/`.
- Mock-first: the frontend must always run without the backend (`VITE_USE_MOCKS=true`).
- Spend tokens carefully. Don't read files you don't need, and don't re-read without a reason. Before a usage window runs low, update `TASKS.md` and `HANDOFF.md`.
- At the start of each session, read `TASKS.md` and the top of `HANDOFF.md`.
- The team is mostly non-coders. Give run steps as copy-paste PowerShell commands.
- Rules and timeline are in `COORDINATION.md`.

- Frontend skills: see `.claude/SKILLS.md`. Search `.claude/skill-library/mengto` for specific effects before building them from scratch.
