# Installed frontend skills (Claude only)

These folders are gitignored because they're large. To restore them, clone the repos below and copy the same folders back.

**Loaded automatically** (`.claude/skills/`):
- `taste-skill` from github.com/Leonxlnx/taste-skill (`skills/taste-skill`)
- `frontend-design` from github.com/anthropics/skills (`skills/frontend-design`)
- `no-ai-design-slop`, `audit-ai-design-slop`, `design-first-ui-prompting` from github.com/mengto/skills (`agent-skills/ui/`)

**Library, used on demand** (`.claude/skill-library/mengto/`): all 295 mengto skills (web-design, 3d, ui, game and more). They're kept out of auto-load so they don't use tokens every turn. Claude searches this folder when a specific effect is needed.
