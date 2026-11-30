#!/usr/bin/env python3
"""
Build COMPONENTS.md and TOKENS.md from styleguide.html + tokens.css.

    python3 design-system/tools/build_catalog.py

Run it after you add or change a component in styleguide.html or a token in
tokens.css. The two .md files are what Claude Code reads (the style guide page is
~240 KB of HTML — too heavy to load for every task). Never edit the .md files by
hand; edit the style guide / tokens / the USAGE table below, then re-run.
"""
import html, io, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
DS = os.path.dirname(HERE)
SG = os.path.join(DS, "styleguide.html")
TOK = os.path.join(DS, "tokens.css")

# --------------------------------------------------------------------------
# Hand-written guidance per style-guide section: when to use it, when not to,
# and which behaviour script it needs. Keyed by the section id in styleguide.html.
# --------------------------------------------------------------------------
USAGE = {
 "buttons":   ("Any action. `.btn` = secondary (default), `.btn.primary` = the ONE main action in a view, `.btn.ghost` = cancel/quiet, `.btn.sm` in toolbars and table rows, `.icon-btn` = icon only (needs aria-label + data-tip). Destructive (delete/remove): `.btn.ghost.danger` + trash icon — red text, red box on hover — opening `MeridianDialog.confirm({danger:true})`.",
               "Navigation between pages (use a link / `.nav-item`). Two primary buttons side by side. A grey `.btn.ghost` for delete (reads as disabled). Solid `.btn.danger` anywhere except the confirm dialog's button.", ""),
 "badges":    ("A record's status. Session outcome: `.plan` / `.partial` / `.review` / `.neutral` / `.warning`. Availability (injuries, squad): `.full` / `.mod` / `.out` — a separate set, never mapped onto plan/partial/review.", "Generic labels or counts (use `.pill`). Picking a colour for decoration.", ""),
 "tags":      ("Tiny uppercase state on a review item (confirmed · open · flag).", "Anything outside review rows — use `.badge`.", ""),
 "inputs":    ("Free text and search. Search with icon = `.field > i.ph + .input`; in the app header use `.input.filled`.", "Choosing from a fixed list (Dropdown), dates (Date picker), long text (`.textarea`). Adding a focus border/glow — focus is the white ↔ blue blinking caret only.", ""),
 "dropdown":  ("Pick one of many (6+) options, or a ⋯ action menu (`data-dropdown=\"menu\"`).", "2–5 options that should all be visible (radio / segmented tabs). Native `<select>`.", "dropdown.js"),
 "formfield": ("Every form control: label above → control → help / error. `.form-row` puts two side by side.", "A lone search box in a toolbar (just `.field`).", ""),
 "choices":   ("Checkbox = several choices / agree. Radio = one of 2–5 visible options. Switch = an on/off that applies immediately.", "Switch inside a form that has a Save button (use checkbox).", ""),
 "tabs":      ("Switch between views of the same page (`.tabs` underline) or a small set of filters/modes (`.segment`).", "Navigating to other pages (sidebar). Filtering a list by many values (filter chips).", ""),
 "misc":      ("Avatar for a person (initials fallback), `.link` for inline text links.", "", ""),
 "legend":    ("Explaining the colours of a chart with 2+ series or a status split.", "Single-series charts (no legend needed).", ""),
 "pills":     ("Neutral counts / labels (`.pill`, `.pill.accent`), session chips, a 6px status dot in dense rows.", "Status of a record (use `.badge`).", ""),
 "card":      ("The container for every block on a page. `.card` = filled #101010; `.card.outline` = transparent with 1px line (Frame 99 uses both).", "Nesting cards inside cards — inside a card use `.stack`, or a small tile with `background:var(--bg-inset)`.", ""),
 "statbar":   ("Label · bar · value rows comparing a few values (e.g. sets done per exercise).", "Progress against a target (use Session targets `.progress` + `.p-target`).", ""),
 "listrow":   ("A CLICKABLE row in a list: leading avatar/icon · title + sub · trailing value · chevron. It has its own 12px/16px padding, background, hover and pointer cursor.", "Static (non-clickable) text — it would sit 16px in from everything else and look clickable. For a plain title + sub line use `.row-title` + `.row-sub` inside a `.toolbar` (badge on the right) or `.stack`. Tabular data (Data table).", ""),
 "metric":    ("A single number with label inside a card or tile.", "A row of headline numbers at the top of a page (KPI group).", ""),
 "toast":     ("Confirming something that just happened, optionally with Undo / Retry / View.", "Errors that need a decision (Dialog) or problems that persist (Alert).", "toast.js"),
 "dialog":    ("A decision or short form that must be answered now; yes/no via `MeridianDialog.confirm()`; clip lightbox (`.dialog.xl.media`).", "Reading details of an item (Drawer). Long multi-step flows (a page).", "overlay.js"),
 "drawer":    ("Looking at one item's details without leaving a list (row click in a table, a review item).", "Decisions / confirmations (Dialog).", "overlay.js"),
 "tooltip":   ("A short plain-text label: every icon-only button, truncated text, a chart bar's value, a term explanation.", "Anything with links/buttons inside (Popover). Essential info that must always be visible.", "overlay.js"),
 "popover":   ("A small floating panel you interact with: filters, an explanation with a link.", "Picking one option (Dropdown). Blocking decisions (Dialog).", "overlay.js"),
 "loading":   ("Skeleton (`.sk-*`) for the first load of a card/table; `.spinner` for small inline waits; `.btn.loading` while submitting.", "Full-page spinners. Showing anything for waits under ~300ms.", ""),
 "empty":     ("A card, table or chart with nothing in it: say what would appear + the action that adds it.", "Leaving a blank card or writing \"No data\".", ""),
 "alert":     ("A problem or notice that stays until resolved (inside a card, or under the page header for the whole page).", "Passing confirmations (Toast). Questions that need an answer (Dialog).", ""),
 "sidebar":   ("The app's left navigation — one per screen, inside `.app`.", "Secondary navigation inside a page (Tabs).", ""),
 "header":    ("The right-aligned top row of every page: `.ctx` text (team · date) · `.field > .input.filled` search · ONE `.btn` for the app-wide action (e.g. Export). Page-specific actions go in `.page-head .ph-actions`.", "Page titles (Page header).", ""),
 "table":     ("Lists of records people compare, sort or export: players, sessions, sets.", "A handful of items with one value each (List row / Stat bar).", "table.js"),
 "pagination":("Tables longer than 20 rows; `Load more` for feeds and clip lists.", "", ""),
 "pagehead":  ("Top of every page under the app header: back link or breadcrumbs, title, actions, one line of context.", "Top-level pages don't get a back link — the sidebar is the way back.", ""),
 "filterbar": ("Above a table or grid that can be searched/filtered: search, quick-filter chips, dropdowns, result count, Clear filters.", "4+ extra filters inline (put them in a Filters popover). Adding your own margin — `.filter-bar` already leaves 16px below it.", "dropdown.js"),
 "clipplayer":("Playing a full exercise clip with moments (reps/events) as ticks + chips; inside a dialog for a lightbox.", "Thumbnails in lists (`.thumb`, `.rr-thumb`).", "clip-player.js"),
 "datepicker":("Any date choice.", "Native `<input type=\"date\">`. Week navigation (Day strip).", "datepicker.js"),
 "daystrip":  ("Moving through a week day by day (Gym page header).", "Picking an arbitrary date (Date picker).", "datepicker.js (optional, for the picker inside)"),
 "weekcal":   ("Reference layout for a week-at-a-glance schedule.", "It is NOT a calendar engine — no drag, no event logic.", ""),
 "greeting":  ("Top-left card of a coach home: eyebrow, greeting title, next session.", "", ""),
 "kpi":       ("A row of 3–4 headline numbers at the top of a dashboard.", "Single metrics inside cards (Metric).", ""),
 "progress":  ("Actual vs target for a few metrics (bar + target tick, % value; `.over` when above).", "Comparing players to each other (Benchmarks).", ""),
 "bench":     ("One player vs a reference (personal / position / match / target) with filter chips.", "", ""),
 "barchart":  ("A value per day / per item, one highlighted (today / selected).", "Long time series (Training load) or 6+ series.", ""),
 "load":      ("A 14–28 day load trend with the safe band and ACWR.", "", ""),
 "stacked":   ("A whole split into parts on one line (squad status, metric mix).", "More than ~5 segments.", ""),
 "radial":    ("Squad status at a glance (≤3 parts) with its legend.", "4+ slices — use a stacked bar or table.", ""),
 "squad":     ("Dense player rows: number · name/position · sparkline · status dot.", "Full player tables (Data table).", ""),
 "sparkline": ("A tiny trend inside a row or tile; the last bar is highlighted automatically.", "Anything that needs axes or exact values.", ""),
 "review":    ("Priority-review items: thumb · tags · meta · three outlined actions when open.", "", ""),
 "avail":     ("Players × days availability at a glance.", "", ""),
 "heatmap":   ("Player × metric (or drill × player) table where colour shows high/low (8 steps).", "Status (use badges) or exact comparisons.", ""),
 "drill":     ("One tile per pitch drill: name · duration, intensity, 2px bar in the drill colour.", "", ""),
 "pitch":     ("Where on the pitch: field lines + heat layer + view chips + drill tiles.", "", ""),
 "logo":      ("Brand mark: white lockup `<img class=\"logo\">` in this dark theme; mark alone only in tight spaces.", "Redrawing, retyping, recolouring, stretching the logo.", ""),
 "barcolours":("Choosing a colour for a data series — add a `.c-*` class to a bar, fill or card.", "Using series colours for UI chrome or status.", ""),
 "layout":    ("Every screen: `.app` > `.sidebar` + `.page` > `.app-header`, `.page-head`, then `.grid` of `.card span-N` (12 columns, 16px gaps). `.stack` stacks blocks inside a card (12px), `.stack.tight` (8px).", "Hand-written margins/gaps or your own grid.", ""),
 "charts":    ("Chrome shared by every chart: `.chart-head` (eyebrow title + `.chart-unit`, right side for a pill/legend), `.bar.nodata` for missing values, `.chart-note` for a one-line footnote, `.legend.row` + `.legend-dot.series.c-*`.", "Inventing a chart header or axis styling.", "overlay.js (for data-tip on bars)"),
 "icons":     ("All icons: `<i class=\"ph ph-NAME\">`.", "Lucide / Feather / inline SVG icons, emoji.", "icons.js (only for legacy data-lucide)"),
}
FOUNDATION_IDS = {"color", "type", "space", "radius", "elevation", "motion", "states", "content", "buildnew", "utilities"}   # rules live in AGENTS.md


HELPERS = """
# Helpers & recipes

<a id="helpers"></a>
## Utility classes
Small classes used inside components and pages.

| Class | Does |
|---|---|
| `.stack` / `.stack.tight` | vertical blocks, 12px / 8px apart (inside cards) |
| `.cluster` | inline row, 12px apart, vertically centred (buttons, meta) |
| `.toolbar` | title left + actions right, wraps |
| `.eyebrow` (`.hero`) | 11px uppercase label — write the text in sentence case |
| `.title-lg` · `.title` · `.subtitle` | 30 / 22 bold · 15 muted |
| `.muted` · `.soft` | text colour steps (`--text-muted`, `--text-soft`) |
| `.num` | tabular digits for numbers in text |
| `.divider` | 1px separator line with 16px margin |
| `.chip` | tiny inline meta (icon + 12px soft text) |
| `[hidden]` | always hides, whatever the component's display |
| `.is-hover` `.is-pressed` `.is-focus` `.is-disabled` | force a state (docs, or keep a trigger looking open) |
| `.c-blue` … `.c-red` | series colour on a bar/fill/card (sets `--c`) |

<a id="recipe-states"></a>
## Recipe · loading → data / empty / error for any data block
```html
<div class="card" id="injuries">
  <div class="chart-head"><span class="eyebrow">Days lost<span class="chart-unit">per week</span></span></div>
  <div data-slot></div>
</div>
<script>
  const slot = document.querySelector('#injuries [data-slot]');
  const SKELETON = '<div class="sk sk-block" style="height:150px"></div>';
  const EMPTY = '<div class="empty sm"><span class="empty-ic"><i class="ph ph-chart-bar"></i></span>' +
                '<span class="empty-title">Not enough data yet</span><span class="empty-text">Shows after 3 recorded sessions.</span></div>';
  const ERROR = '<div class="empty sm"><span class="empty-ic" style="background:var(--status-review-bg)"><i class="ph ph-warning-circle" style="color:var(--status-review)"></i></span>' +
                '<span class="empty-title">Couldn\\'t load this chart</span><div class="empty-act"><button class="btn sm" data-retry>Retry</button></div></div>';
  async function load() {
    slot.innerHTML = SKELETON;
    try { const rows = await fetchData(); slot.innerHTML = rows.length ? renderChart(rows) : EMPTY; }
    catch (e) { slot.innerHTML = ERROR; slot.querySelector('[data-retry]').onclick = load; }
  }
  load();
</script>
```

<a id="recipe-table"></a>
## Recipe · table with skeleton rows, empty row, filtering
```html
<div class="table-wrap"><table class="dtable" data-sortable>
  <thead><tr><th class="sortable">Player</th><th class="sortable">Injury date</th><th class="sortable num">Days out</th><th>Status</th></tr></thead>
  <tbody></tbody>
</table></div>
<script>
  const tb = document.querySelector('.dtable tbody');
  const skeletonRows = n => Array.from({length:n}, () =>
    '<tr><td><div class="cell-player"><span class="sk sk-circle"></span><span class="sk sk-line mid" style="width:120px"></span></div></td>' +
    '<td><span class="sk sk-line" style="width:70px"></span></td><td class="num"><span class="sk sk-line" style="width:30px;margin-left:auto"></span></td>' +
    '<td><span class="sk sk-line short"></span></td></tr>').join('');
  const emptyRow = cols => `<tr><td colspan="${cols}"><div class="empty sm"><span class="empty-ic"><i class="ph ph-magnifying-glass"></i></span>` +
    '<span class="empty-title">No players match</span><span class="empty-text">Try a different name or remove a filter.</span></div></td></tr>';
  const F = MeridianFormat;
  function render(rows) {
    tb.innerHTML = rows.length ? rows.map(r =>
      `<tr class="clickable"><td><div class="cell-player"><span class="pc-ava">${r.no}</span><div><span class="pc-name">${F.player(r.no)}</span><span class="pc-sub">${F.shirt(r.no)}</span></div></div></td>` +
      `<td data-sort="${r.date}">${F.date(r.date)}</td><td class="num">${F.num(r.days)}</td><td><span class="badge ${r.avail}">${r.label}</span></td></tr>`).join('')
      : emptyRow(4);
    MeridianTable.resort(document.querySelector('.dtable'));   // keep the user's sort after re-render
  }
  tb.innerHTML = skeletonRows(6);
</script>
<!-- row menus: the table doesn't clip them. If you add .table-wrap.scroll, give menus in the last rows .dd-menu.up -->
```

<a id="recipe-form-dialog"></a>
## Recipe · short form in a dialog (date + validation + toast)
```html
<button class="btn primary" data-open="addInjury"><i class="ph ph-plus"></i>Add injury</button>
<dialog class="dialog" id="addInjury">
  <form method="dialog" class="form" id="injForm" novalidate>
    <div class="dlg-head"><h2 class="dlg-title">Add injury</h2><button class="icon-btn plain dlg-close" data-close aria-label="Close" type="button"><i class="ph ph-x"></i></button></div>
    <div class="dlg-body"><div class="form">
      <div class="form-field" id="fType"><label class="f-label" for="type">Injury<span class="f-req">*</span></label>
        <input class="input" id="type"><span class="f-help">e.g. Hamstring strain</span>
        <span class="f-error"><i class="ph ph-warning-circle"></i>Enter the injury</span></div>
      <div class="form-field"><span class="f-label">Date of injury</span>
        <div class="datepicker" data-datepicker data-name="date">
          <button class="dp-trigger dp-field" type="button"><i class="ph ph-calendar-blank"></i><span class="dp-label"></span><i class="ph ph-caret-down dp-caret"></i></button></div></div>
    </div></div>
    <div class="dlg-foot"><button class="btn ghost" data-close type="button">Cancel</button><button class="btn primary" type="submit">Save injury</button></div>
  </form>
</dialog>
<script>
  injForm.addEventListener('submit', e => {
    const ok = type.value.trim() !== '';
    fType.classList.toggle('invalid', !ok); type.setAttribute('aria-invalid', String(!ok));
    if (!ok) { e.preventDefault(); type.focus(); return; }
    MeridianToast.show('Injury added', { type: 'success' });
  });
</script>
<!-- dialogs don't clip their content, so the date picker / dropdown menus open normally.
     Only dialog.dialog.scroll makes the body scroll (and would clip menus). -->
```
"""

def clean(t):
    t = re.sub(r"<[^>]+>", "", t or "")
    return re.sub(r"\s+", " ", html.unescape(t)).strip()

def main():
    s = io.open(SG, encoding="utf-8").read()
    nav = s[s.find('<nav class="sg-nav">'):s.find("</nav>")]
    group, groups, order = "General", {}, []
    for m in re.finditer(r'<div class="grouplabel">(.*?)</div>|<a href="#([^"]+)">(.*?)</a>', nav):
        if m.group(1): group = clean(m.group(1))
        else: groups[m.group(2)] = group; order.append(m.group(2))

    secs = {}
    for m in re.finditer(r'<section id="([^"]+)">', s):
        sid = m.group(1); end = s.find("</section>", m.end())
        body = s[m.end():end]
        title = clean((re.search(r"<h2[^>]*>(.*?)</h2>", body, re.S) or [None, sid])[1])
        desc = clean((re.search(r'<p class="c-desc">(.*?)</p>', body, re.S) or [None, ""])[1])
        codes = [html.unescape(c) for c in re.findall(r'data-p="code"[^>]*>\s*<pre><code>(.*?)</code></pre>', body, re.S)]
        secs[sid] = (title, desc, codes)

    out = ["# Meridian components — catalogue for Claude Code",
           "",
           "> GENERATED by `tools/build_catalog.py` from `styleguide.html` — do not edit by hand.",
           "> Search this file (e.g. `grep -n \"^## \" COMPONENTS.md`) to find the component you need, copy its markup,",
           "> and follow its *Use / Not for* lines. Rules for everything are in `AGENTS.md`; values are in `TOKENS.md`.",
           "> Live preview of any entry: `styleguide.html#<id>`.",
           "", "## Index", ""]
    cur = None
    for sid in order:
        if sid in FOUNDATION_IDS or sid == "overview": continue
        g = groups[sid]
        if g != cur: out.append(f"\n**{g}** — "); cur = g
        out[-1] += f"[{secs[sid][0]}](#{sid}) · "
    out.append("\n**Helpers & recipes** — [Utility classes](#helpers) · [Loading → data / empty / error](#recipe-states) · [Table with skeleton + filtering](#recipe-table) · [Form in a dialog](#recipe-form-dialog)")
    out = [l.rstrip(" ·") for l in out]
    cur = None
    for sid in order:
        if sid in FOUNDATION_IDS or sid == "overview" or sid not in secs: continue
        title, desc, codes = secs[sid]
        g = groups[sid]
        if g != cur: out += ["", f"# {g}", ""]; cur = g
        use, avoid, js = USAGE.get(sid, ("", "", ""))
        out += [f'<a id="{sid}"></a>', f"## {title}", f"`styleguide.html#{sid}`" + (f" · needs `{js}`" if js else ""), ""]
        if desc: out += [desc, ""]
        if use: out.append(f"- **Use:** {use}")
        if avoid: out.append(f"- **Not for:** {avoid}")
        if use or avoid: out.append("")
        for c in codes:
            lines = c.strip("\n").split("\n")
            # long inline SVG paths make snippets unreadable — shorten them
            lines = [re.sub(r'(d="[^"]{60})[^"]{40,}"', r'\1…"', l) for l in lines]
            if len(lines) > 45: lines = lines[:45] + [f"<!-- … {len(lines) - 45} more lines: see styleguide.html#{sid} -->"]
            out += ["```html", *lines, "```", ""]
    out += ["", HELPERS.strip()]
    io.open(os.path.join(DS, "COMPONENTS.md"), "w", encoding="utf-8").write("\n".join(out).rstrip() + "\n")

    # ---------------- TOKENS.md: every token with its value and comment, by section
    t = io.open(TOK, encoding="utf-8").read()
    t = t[t.find(":root"):]
    lines = ["# Meridian tokens — index for Claude Code", "",
             "> GENERATED by `tools/build_catalog.py` from `tokens.css` — do not edit by hand.",
             "> Use semantic tokens (bg-, text-, border-, accent, status-, series-, space-, layout, z-, dur-, state-).",
             "> Never use the primitives (`--ink-*`, `--blue-*`, `--grey-*` …) or the LEGACY aliases in new code.", ""]
    section = None
    for raw in t.split("\n"):
        h = re.match(r"\s*/?\*?\s*=*\s*(\d+[a-z]?\s*·\s*[^=*]+?)\s*(?:\(|\*|$)", raw)
        if re.match(r"\s*\d+[a-z]?\s*·", raw.strip(" /*=")) or "LEGACY ALIASES" in raw:
            name = raw.strip(" /*=")
            name = re.sub(r"\s{2,}.*", "", name)
            if "LEGACY" in name:
                lines += ["", "## Legacy aliases — prototype pages only, never in new code"]; section = "legacy"; continue
            lines += ["", f"## {name}", "", "| Token | Value | Use |", "|---|---|---|"]; section = name; continue
        if section == "legacy": continue
        for m in re.finditer(r"(--[a-z0-9-]+)\s*:\s*([^;]+);(?:\s*/\*\s*(.*?)\s*\*/)?", raw):
            n, v, c = m.group(1), m.group(2).strip(), (m.group(3) or "").strip()
            if section is None: continue
            v = v.replace("|", "\\|")
            lines.append(f"| `{n}` | `{v}` | {c.replace('|', '/')} |")
    io.open(os.path.join(DS, "TOKENS.md"), "w", encoding="utf-8").write("\n".join(lines).rstrip() + "\n")
    print("COMPONENTS.md:", sum(1 for k in order if k in secs and k not in FOUNDATION_IDS and k != "overview"), "components ·",
          "TOKENS.md:", sum(1 for l in lines if l.startswith("| `")), "tokens")
    missing = [k for k in order if k in secs and k not in FOUNDATION_IDS and k != "overview" and k not in USAGE]
    if missing: print("no USAGE entry for:", ", ".join(missing))

if __name__ == "__main__":
    main()
