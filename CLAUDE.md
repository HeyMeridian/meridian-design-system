# Meridian Design System

Claude Code loads this file automatically when working in or near this folder.
All UI work follows the design-system rules below — read them before building anything.

@AGENTS.md

Component markup lives in `COMPONENTS.md` (search it, read only the entry you need);
token values live in `TOKENS.md`. Don't load `styleguide.html` — it's the visual version for people.

**Using this in another project:** copy the whole `design-system/` folder into the project and
add this line to that project's root `CLAUDE.md`:

    @design-system/AGENTS.md
