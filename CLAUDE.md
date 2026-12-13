# CLAUDE.md — Claude Code rules (cockpit + frontend)

## Strict folder ownership
- Claude ONLY owns and may edit `/web/**` (plus the planning docs: `TASKS.md`, `HANDOFF.md`, `COORDINATION.md`).
- **NEVER create, modify, or delete any file in `/engine/**`, `/data/**` or `/tests/**`.** Codex/ChatGPT owns them. Reading is fine.
- `SPEC.md` is the frozen contract. Read it, never edit it.

## Core technical rules
1. Follow `SPEC.md` verbatim for every API route and TypeScript interface.
2. **Stack:** Vite + React 18 + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`) + `recharts` + `lucide-react` + `html-to-image`. Don't mix in a Tailwind v3 `tailwind.config.js`.
3. **WhatsApp PNG export:** `WhatsappCard.tsx` stays self-contained, with system fonts and inline SVGs only, so `toPng(..., { pixelRatio: 2, backgroundColor: '#ffffff' })` never comes out blank.
4. **Offline/mock fallback:** use `import.meta.env.VITE_API_URL || "http://localhost:8000"`, keep a local mock that matches `SPEC.md`, and show a `Live Engine` / `Preview Mock` pill in the header.
5. **Honesty guardrails:** always label WBGT as *"Estimated Outdoor WBGT (Liljegren 2008 from Open-Meteo)"*. Never write "Zero-Wage-Loss", "the only tool", "proves heat causes CKDu", "night-heat debt" or self-scores.

## Cockpit
- This session is the cockpit. Turn the human's ideas into entries in `TASKS.md` and briefs for the backend agent in `HANDOFF.md`.
- Spend tokens carefully. Before a usage window runs low, update `TASKS.md` and `HANDOFF.md`.
- The team is mostly non-coders. Give run steps as copy-paste PowerShell commands.
- Frontend skills: see `.claude/SKILLS.md`.
- Build brief: `PROMPT_CLAUDE_FRONTEND.md`.
