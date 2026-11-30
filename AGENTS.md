# Meridian Design System — instructions for Claude Code

**Read this before you build or change any UI.** Build by reusing components and tokens;
never invent a style. Dark theme only · desktop only · Urbanist · Phosphor icons.

## 1 · Where things are — read in this order
| File | What | How to use it |
|---|---|---|
| `AGENTS.md` | This file — rules, decisions, recipes | Always read first |
| `COMPONENTS.md` | Every component (use / not-for / markup), utility classes, and recipes for loading/empty/error, tables and dialog forms | `grep -n "^## " COMPONENTS.md`, then read only the entries you need |
| `TOKENS.md` | Every token with value and purpose | Look up a token; never guess a value |
| `tokens.css` | The values (single source of truth) | Edit only for a deliberate global change |
| `components.css` | The component CSS | Add a component here only via the recipe in §6 |
| `*.js` | Behaviour: `dropdown` `datepicker` `toast` `overlay` `table` `clip-player` `format` `icons` | Include once, only those the page uses |
| `styleguide.html` | Visual catalogue (~240 KB) | For humans; don't load it — use the .md files. Open `#<id>` only to check a look |

`COMPONENTS.md` and `TOKENS.md` are generated: after changing `styleguide.html` or
`tokens.css`, run `python3 design-system/tools/build_catalog.py`.

## 2 · Page setup
```html
<link rel="stylesheet" href="design-system/tokens.css">
<link rel="stylesheet" href="design-system/components.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/regular/style.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Urbanist:wght@400;500;600;700;800&display=swap">
<script src="design-system/format.js"></script>      <!-- + only the behaviour scripts you need -->

<div class="app">
  <aside class="sidebar">…</aside>                    <!-- COMPONENTS.md › Sidebar -->
  <main class="page">
    <header class="app-header">…</header>             <!-- context · search · action -->
    <div class="page-head">…</div>                    <!-- back/crumbs · title · actions -->
    <div class="grid">                                <!-- 12 columns, 16px gaps -->
      <div class="card span-6">…</div><div class="card span-6">…</div>
    </div>
  </main>
</div>
```

## 3 · "I need…" → use this
| I need… | Use | Not |
|---|---|---|
| an action | `.btn` (secondary) · `.btn.primary` (one per view) · `.btn.ghost` · `.icon-btn` + `data-tip` | links styled as buttons |
| a destructive action (delete, remove) | `.btn.ghost.danger` with a trash icon — red, box on hover — that opens `MeridianDialog.confirm({danger:true})` | grey ghost (looks disabled), solid red outside the confirm |
| to confirm a destructive action | `MeridianDialog.confirm({danger:true})` | `window.confirm` |
| a short form / decision now | `<dialog class="dialog">` | custom modal + scrim |
| one item's details from a list | `<dialog class="drawer">` | a new page / dialog |
| a label on hover | `data-tip="…"` | `title=""` |
| a floating panel with controls | `.popover-wrap > .popover` | dropdown hacks |
| pick 1 of many (6+), or any choice in a filter bar | Dropdown `data-dropdown` | `<select>` |
| pick 1 of 2–5 inside a form | radio `.radio` · or `.segment` tabs for view modes | dropdown |
| on/off that applies now | `.switch` | checkbox |
| a date | Date picker `data-datepicker` | `<input type=date>` |
| a text field | `.form-field` > `.f-label` + `.input`/`.textarea` + `.f-help` | bare inputs |
| outcome status of a session/record | `.badge.plan/.partial/.review/.neutral/.warning` | coloured text |
| availability (injury, squad) | `.badge.full/.mod/.out` (own colours) | plan/partial/review |
| a neutral count / label | `.pill` | `.badge` |
| a title + sub line (static, e.g. in a drawer) | `.toolbar` > (`.row-title` + `.row-sub`) + badge — no padding, aligns with the rest | `.list-row` (clickable rows only: adds 16px inset, hover, pointer) |
| "it worked" | `MeridianToast.show()` | alert banners |
| a lasting problem | `.alert.info/.success/.warning/.error` | toast |
| nothing to show | `.empty` (+ action) | blank card, "No data" |
| waiting | `.sk-*` skeleton (first load) · `.spinner` · `.btn.loading` | full-page spinner |
| records to compare / sort | `.table-wrap > table.dtable[data-sortable]` + `.pagination` | divs in a grid |
| search + filters above a list | `.filter-bar` | ad-hoc toolbar |
| video of a set | `.clip-player[data-moments]` (lightbox: inside `dialog.dialog.xl.media`) | `<video controls>` |
| a chart | pick from the question → `COMPONENTS.md` Coach-home charts; rules §5 | new chart styles |
| a date / number / unit in text | `MeridianFormat.*` | string building |
| loading → data / empty / error, skeleton table rows, a form in a dialog | the **Recipes** at the end of `COMPONENTS.md` | inventing the pattern |

## 4 · Hard rules
1. **Tokens only.** No hex, px radius, font size, shadow or z-index literal in new CSS — use
   `var(--token)` from `TOKENS.md`. Primitives (`--ink-*`, `--blue-*`, `--grey-*`) and the legacy
   aliases (`--color-*`, `--c-*`, `--r-*`) are off-limits in new code.
2. **Reuse before you build.** Search `COMPONENTS.md`; compose existing classes. A new component
   only when nothing fits (§6).
3. **States come free** — never hand-style hover/pressed/focus/disabled. Disabled = `disabled`
   attribute; selected = `.active`/`.on` (#1F1F1F fill, never blue); submitting = `.btn.loading`.
   Never remove the focus ring — except text inputs: they show focus by the caret blinking
   white → blue (`--caret-a` / `--caret-b`), with no border colour change or glow (owner decision).
   Destructive: `.btn.ghost.danger` starts it (in drawer/dialog footers it sits on the far left,
   `margin-right:auto`); the solid `.btn.danger` appears only as the confirm dialog's button.
4. **Status colours mean status** (plan met green · partial orange · needs review red · not
   observed grey) — never decoration. **Series colours mean metrics** — never UI chrome.
5. **Radius:** 12px (`--radius-md`) for cards, tiles, buttons, inputs, nav pills, dialogs;
   `--radius-sm` (8px) for things ≤27px tall (chips, badges, avatars-in-rows); 4px tags/thumbs.
   (`--radius-lg` is also 12px on purpose — an owner decision; write `--radius-md` in new code.)
6. **Icons:** Phosphor only — `<i class="ph ph-NAME"></i>`. Play buttons: circular, filled triangle.
7. **Logo:** files in `assets/` only; white lockup `<img class="logo">` (22px); never redraw/recolour.
8. **Layout:** page header → 24px → filter bar → 16px → table/grid (both built in) · back link / breadcrumbs only on pages below the top level (Home, Gym, Players… have none) · sidebar 197 · 12px sidebar inset · 16px page margin · 24px top · 16px between cards
   · 32px between sections · 12px inside cards · 8px label→value · 4px minimum. Spans 6+6, 3×4,
   4×3, 8+4. Desktop only: design 1280, min 1200 — no mobile breakpoints.
9. **Layers & shadows:** cards flat. Floating = `--shadow-menu` (tooltip, popover) or `--shadow-pop`
   (menus, dialogs, drawers, toasts). z-index only `--z-*`.
10. **Motion:** `--dur-fast` hover · `--dur` menus/toasts · `--dur-slow` drawers/dialogs; ≤300ms;
    only on appear/disappear/state change.
11. **Words:** sentence case (`.eyebrow` uppercases for you), UK spelling, no "!", no full stop on
    labels/buttons/toasts. Buttons verb + noun ("Save session"; never OK/Submit/Yes). Errors =
    what happened + how to fix. Glossary: session · set · rep · clip · moment · programme · load (AU).
12. **Formats** via `format.js`: "Wed 25 Nov", "09:30", "00:28", "1 h 15 min", "1,240", "8.5%",
    "62 m/min", "−8%", "Player 03", "—" for missing (never 0 / N/A).

## 5 · Charts
Title + unit once in `.chart-head` (`.chart-unit`) · values on the bars, no y-axis/gridlines ·
one highlight in accent, the rest `--bar-base` · fixed metric colours: Distance `.c-indigo`,
HSR `.c-orange`, Sprint `.c-purple`, Load `.c-blue` (drill colours only on drill tiles) · max 6
colours · `data-tip` on every bar ("Wed 25 Nov · 620 AU") · missing = `.bar.nodata` + "—" ·
bars start at 0 · loading skeleton / `.empty.sm` / error + Retry inside the card.

## 5b · JavaScript API (all globals; include the script once)
| Script | API |
|---|---|
| `format.js` | `MeridianFormat.date(d, 'short'│'long'│'day'│'relative')` · `dateRange(a,b)` · `time(d)` · `timeRange(a,b)` · `clock(sec)` · `minutes(min)` · `num(n,{dp,sign})` · `pct(n,{dp,sign})` · `unit(n,'kg',{dp})` · `delta(n,'%')` · `player(n)` · `shirt(n)` · `join(...parts)` · `MISSING` ("—"). Dates: `Date` or `"YYYY-MM-DD"` |
| `overlay.js` | markup: `[data-open="id"]` opens a `dialog.dialog`/`dialog.drawer`; `[data-close]` (or `data-close="confirm"`) closes; `data-static` stops backdrop-close · `MeridianDialog.open(id)` · `.close(id)` · `.confirm({title, message, confirmLabel, cancelLabel, danger, icon})` → `Promise<boolean>` · `data-tip="…"` (`data-tip-pos="bottom"`) · `.popover-wrap > [data-popover] + .popover` |
| `toast.js` | `MeridianToast.show(msg, {type:'success'│'error'│'info', action:{label,onClick}, duration, close})` → `{dismiss()}` |
| `dropdown.js` | `.dropdown[data-dropdown]` (select): `change` → `e.detail {value,label}`, `data-value`, `data-name` (hidden input) · `[data-dropdown="menu"]`: `select` → `e.detail {action,label}` · `.dd-menu.right` / `.up` |
| `datepicker.js` | `.datepicker[data-datepicker]`: `change` → `e.detail.value` ("YYYY-MM-DD"); `data-value/min/max/name/align/format="long"`; `el.datepicker.value` get/set · `MeridianDatepicker.init(el)` for late elements |
| `table.js` | `table.dtable[data-sortable]` + `th.sortable`; `td[data-sort]` (numbers or ISO dates); `sort` event · `MeridianTable.init(root)` · `MeridianTable.resort(table)` after re-rendering rows |
| `clip-player.js` | `.clip-player[data-clip-player][data-moments="sec:Label,…"]` > `.cp-stage > video` · `moment` event · `MeridianClipPlayer.init(el)` |

## 6 · Building a NEW component (only when §3 and COMPONENTS.md have nothing)
1. **Compose first.** Most "new" things are a `.card` + `.chart-head`/`.card-head` + `.stack` +
   existing atoms. If composition works, write no CSS.
2. **Name it.** One short lowercase block name (`.readiness`), children prefixed with a 2–3 letter
   abbreviation (`.rd-ring`, `.rd-value`) that no other component uses (`grep` components.css),
   modifiers as extra classes (`.readiness.compact`), state via `.active` (current) / `.on`
   (toggled) / `.open` / `.done` (completed step) / `[disabled]`. No IDs for styling, no BEM `__`/`--`.
3. **Build from tokens** using this skeleton:
   ```css
   /* Readiness — one-line purpose ---------------------------------------- */
   .readiness{display:flex;flex-direction:column;gap:var(--stack-gap);
     padding:var(--card-pad);background:var(--bg-surface);border-radius:var(--radius-md)}
   .rd-label{font-size:var(--text-eyebrow);font-weight:var(--weight-semibold);
     letter-spacing:var(--tracking-eyebrow);text-transform:uppercase;color:var(--text-soft)}
   .rd-value{font-size:var(--text-xl);font-weight:var(--weight-bold);color:var(--text);font-variant-numeric:tabular-nums}
   .readiness:hover{background:var(--state-hover-subtle)}                 /* only if clickable */
   .readiness:focus-visible{outline:none;box-shadow:var(--focus-ring)}    /* only if focusable */
   ```
   Sizes: controls `--control-h` 42 / `-sm` 34 / `-xs` 28; type `--text-xs` 12 → `--text-3xl` 30;
   icons `--icon-sm/md/lg/xl`. Surfaces step up: page → surface → subtle → elevated → hover.
   Text steps down: `--text-strong` → `--text` → `--text-muted` → `--text-soft` → `--text-faint`.
4. **Cover the states** that apply: hover, focus-visible, disabled, selected, loading, empty, error.
5. **Register it:** add CSS to `components.css` (with a header comment + add to the catalogue at
   the top), add a section with Preview + Code to `styleguide.html` (keep page order = nav order),
   add its *Use / Not for* line to `USAGE` in `tools/build_catalog.py`, run the script.
   **Can't edit the design-system folder** (it's vendored / read-only for this task)? Put the CSS
   in the page's stylesheet under `/* NEW COMPONENT: <name> — propose for the design system */`,
   follow every other rule, and tell the user it should be registered.
6. **Behaviour** goes in a small `design-system/<name>.js` that auto-inits from a `data-` attribute
   and exposes `window.Meridian<Name>` — follow `table.js` / `dropdown.js`.

## 7 · Before you finish — check
- [ ] No literal colours / px radii / z-index / font-sizes in new CSS (`grep -nE "#[0-9a-fA-F]{3,6}|z-index:[0-9]"`)
- [ ] Every interactive element is a `<button>`/`<a>`/input, keyboard reachable, icon-only ones have `aria-label` + `data-tip`
- [ ] Empty, loading and error states exist for every data block
- [ ] Dates, numbers and units come from `MeridianFormat`
- [ ] Copy follows §4.11 (sentence case, verb + noun buttons, no "!")
- [ ] Only one `.btn.primary` per view; destructive actions confirm via `MeridianDialog.confirm`
- [ ] New component registered (§6.5) and `build_catalog.py` re-run
