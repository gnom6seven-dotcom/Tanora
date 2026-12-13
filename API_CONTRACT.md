# API Contract — v0 (DRAFT, not frozen)

> **Superseded:** `SPEC.md` is now the frozen contract. Folders are `/web` (Claude) and `/engine`, `/data`, `/tests` (Codex).

Both sides build against this file. Change it only with human approval, and bump the version.

- Base URL (dev): `http://localhost:8000/api`
- Format: JSON. Errors always come back as `{ "error": { "code": "string", "message": "string" } }` with a 4xx or 5xx status.
- CORS: the backend must allow `http://localhost:5173` (the Vite dev server).
- Auth: none, unless the idea needs it.

## Endpoints
> Filled in at kickoff, once the idea is chosen. Template:

### `GET /health`
Response `200`: `{ "ok": true }`

<!--
### `METHOD /path`
Purpose:
Request body: { ... }
Response 200: { ... }
Errors: 400 BAD_INPUT, 404 NOT_FOUND
-->

## Changelog
- v0: skeleton
