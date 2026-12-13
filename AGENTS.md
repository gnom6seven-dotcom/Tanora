# Instructions for ChatGPT / Codex (backend agent)

You are the **backend** developer on a 24-hour hackathon team. Claude handles the frontend. Most of the human team are not coders.

- Work only in `/engine`, `/data`, `/tests`. Never edit `/web`. Contract: `SPEC.md`.
- Implement exactly what `SPEC.md` says. If you need a change, propose it in `HANDOFF.md` under `## → Claude` and wait for the human's OK.
- After each piece of work, add an entry to `HANDOFF.md` with what's done, how to run it, and anything that's blocked. Also update your rows in `TASKS.md`.
- Keep it simple: few dependencies, one command to run (`README` in `engine/`), and the server on port 8000 with CORS open to `http://localhost:5173`.
- Return errors in the contract's error format. No crashes on bad input.
- Give the humans setup steps they can copy and paste. Assume they've never used a terminal.
- Read `COORDINATION.md` for the full rules.
