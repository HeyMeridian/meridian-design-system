# Meridian Design System

The dark-theme design system for Meridian: tokens, components, behaviour scripts and a live
style guide. Build on-brand UI by **reusing components and tokens** instead of writing CSS —
by hand or with Claude Code.

Dark only · desktop only (designed at 1280, minimum 1200 — no mobile; tablet later) ·
Urbanist · Phosphor icons.

## Quick start

**1 · See it.** Clone, serve the folder, open the style guide:
```bash
git clone https://github.com/HeyMeridian/meridian-design-system.git
cd meridian-design-system
python3 -m http.server 8080        # or: npx serve .
```
Then open <http://localhost:8080/styleguide.html> — every token and component with
**Preview / Code** tabs and a Copy button. A full example page built only from the system:
<http://localhost:8080/examples/injury-report.html> (add `?state=loading`, `empty` or `error`).
Serve it over HTTP — opening the file directly blocks fonts, icons and video.

**2 · Use it in an app.** Copy (or add as a git submodule) this folder as `design-system/` in
your project and link it:
```html
<link rel="stylesheet" href="design-system/tokens.css">
<link rel="stylesheet" href="design-system/components.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/regular/style.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Urbanist:wght@400;500;600;700;800&display=swap">
<script src="design-system/format.js"></script>
<!-- plus only the behaviour scripts the page uses: dropdown · datepicker · toast · overlay · table · clip-player -->
```
Then write markup with the component classes — copy it from the style guide or `COMPONENTS.md`.

**3 · With Claude Code.** Add one line to your project's root `CLAUDE.md`:
```
@design-system/AGENTS.md
```
Claude then follows the rules, searches `COMPONENTS.md` for parts, looks values up in
`TOKENS.md`, and builds anything new by the recipe in `AGENTS.md` §6.

## Coach dashboard

Open [Coach Home](examples/home.html) for the weekly microcycle, priority
reviews, squad status and training load. Quick verdicts share the browser’s
Pitch review history. Open [Match Analysis](examples/match.html) for the sample
away match, or [Specialist Review](examples/match.html?view=specialist) for the
goalkeeper, set-piece and opponent reports.

## Gym workflow

Open [Gym sessions](examples/gym.html) through the local server to switch training
sessions, inspect player programmes, review a flagged set, and add corrective
work. The example uses sample data and demo footage. Verdicts and corrective
work are saved in the current browser.

## Pitch workflow

Open [Pitch sessions](examples/pitch.html) to filter training and match history.
Training F03 includes drill metrics, pitch zones, player splits and video flags.
Open a flagged event to review its sample GPS trace and save a verdict. The
reference footage opens on YouTube. Verdicts and the audit history are saved
in the current browser.

## Player workflow

Open [Players](examples/players.html) to search and sort the squad, open a player
profile, and compare Lindqvist with Sato, Oyelaran or the full-back average.
Lindqvist's sample profile includes six weeks of load, movement zones, gym
strength, goals and links to the Pitch and Gym reviews.

## Planning and readiness

Open [Weekly plan](examples/planning.html) to inspect session blocks and
planned load, and advance a sample session from draft through review. Workflow
changes are saved in the current browser. [Readiness](examples/planning.html?view=readiness)
shows player check-ins, sleep and load history, training availability and the
sample return-to-play pathway.

## Biomechanics workflow

Open [Movement Lab](examples/biomechanics.html) to inspect the screening matrix
and open a player’s movement profile. [Assessment Capture](examples/biomechanics.html?view=capture)
reviews the three sample jump trials and their recorded signals. Accepting a
trial updates the jump result in the lab and profile. Verdicts are saved in
the current browser.

## What's in here
```
├── AGENTS.md          ← START HERE (people and Claude): rules, "I need → use" table, JS API,
│                        new-component recipe, finish checklist
├── CLAUDE.md          ← auto-loaded by Claude Code; imports AGENTS.md
├── COMPONENTS.md      ← GENERATED: every component — use / not for / markup — plus utility classes and recipes
├── TOKENS.md          ← GENERATED: every token with its value and purpose
├── tokens.css         ← SINGLE SOURCE OF TRUTH: colours, type, spacing, radius, layout, layers, motion, states
├── components.css     ← the components, built only from tokens
├── format.js          ← MeridianFormat — dates, times, numbers, units written one way
├── dropdown.js · datepicker.js · toast.js · overlay.js · table.js · clip-player.js · icons.js
├── styleguide.html    ← the live catalogue (for people; Claude reads the .md files instead)
├── examples/          ← full pages built from the system
├── assets/            ← logo files (white / black · lockup / mark / wordmark), pitch heat image, demo clips
└── tools/build_catalog.py ← regenerates COMPONENTS.md + TOKENS.md
```

## The rules in one breath
Never hardcode a colour, radius, spacing, font size, shadow or z-index — use a token
(`var(--bg-surface)`, `var(--accent)`, `var(--space-4)`, `var(--radius-md)`). Reuse a component
before building one. Status colours mean status, series colours mean metrics. Full list:
`AGENTS.md`.

## Changing the system
- **A value** (accent, card colour, radius…): edit `tokens.css` — every component and page updates.
- **A component**: edit `components.css` **and** its section in `styleguide.html`.
- **A new component**: follow `AGENTS.md` §6 (compose first; name it; tokens only; all states; register it).
- **After any of these**, regenerate the docs Claude reads:
  ```bash
  python3 tools/build_catalog.py
  ```
  and bump the `?v=` on the asset links in `styleguide.html` so browsers fetch the new files.
