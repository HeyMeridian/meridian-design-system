/* ============================================================================
   MERIDIAN DESIGN SYSTEM · DATE PICKER
   ----------------------------------------------------------------------------
   Drop-in date dropdown. Include once:   <script src="design-system/datepicker.js"></script>
   Then any element like this becomes a working date picker:

     <div class="datepicker" data-datepicker data-value="2026-10-07" data-name="sessionDate">
       <button class="dp-trigger" type="button">
         <i class="ph ph-calendar-blank"></i><span class="dp-label"></span><i class="ph ph-caret-down dp-caret"></i>
       </button>
     </div>

   Options (all optional, as data- attributes on the .datepicker element):
     data-value="YYYY-MM-DD"   initial date            (default: today)
     data-min / data-max       earliest / latest date that can be picked
     data-name="field"         also writes the value into a hidden <input name="field"> (for forms)
     data-align="right"        open the popover aligned to the right edge
     data-format="long"        label as "Wednesday 7 October" instead of "Wed 7 Oct"

   Reading the value:
     el.addEventListener('change', e => console.log(e.detail.value))   // "2026-10-07"
     el.datepicker.value            // get
     el.datepicker.value = '2026-11-02'   // set
   Elements added later: MeridianDatepicker.init(el)  (or .initAll()).
   Weeks start on Monday. Keyboard: Esc closes; arrow keys move between days.
   ============================================================================ */
(function () {
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var MON3 = MONTHS.map(function (m) { return m.slice(0, 3); });
  var DAY3 = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  var DOW = ['M','T','W','T','F','S','S'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function same(a, b) { return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function today() { var t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }

  function init(root) {
    if (!root || root.datepicker) return root && root.datepicker;
    var value = parse(root.dataset.value) || today();
    var min = parse(root.dataset.min), max = parse(root.dataset.max);
    var view = new Date(value.getFullYear(), value.getMonth(), 1);
    var trigger = root.querySelector('.dp-trigger');
    var label = root.querySelector('.dp-label');
    var hidden = null;
    if (root.dataset.name) {
      hidden = document.createElement('input');
      hidden.type = 'hidden'; hidden.name = root.dataset.name;
      root.appendChild(hidden);
    }

    var pop = document.createElement('div');
    pop.className = 'dp-pop'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Choose date');
    pop.innerHTML =
      '<div class="dp-head"><span class="dp-my"></span><div class="dp-nav">' +
        '<button type="button" class="dp-arrow" data-step="-1" aria-label="Previous month"><i class="ph ph-caret-left"></i></button>' +
        '<button type="button" class="dp-arrow" data-step="1" aria-label="Next month"><i class="ph ph-caret-right"></i></button>' +
      '</div></div>' +
      '<div class="dp-dow">' + DOW.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
      '<div class="dp-grid" role="grid"></div>' +
      '<div class="dp-foot"><button type="button" class="dp-today">Today</button></div>';
    root.appendChild(pop);
    var my = pop.querySelector('.dp-my'), grid = pop.querySelector('.dp-grid');

    function allowed(d) { return !(min && d < min) && !(max && d > max); }
    function fmt(d) {   // same rules as MeridianFormat.date: "Wed 7 Oct", year only when it isn't this year
      if (window.MeridianFormat) return MeridianFormat.date(d, root.dataset.format === 'long' ? 'long' : undefined);
      var yr = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
      return DAY3[d.getDay()] + ' ' + d.getDate() + ' ' + MON3[d.getMonth()] + yr;
    }
    function paintLabel() {
      if (label) label.textContent = fmt(value);
      if (hidden) hidden.value = iso(value);
      if (trigger) trigger.setAttribute('aria-label', 'Date: ' + fmt(value));
    }
    function render() {
      my.textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear();
      var first = new Date(view.getFullYear(), view.getMonth(), 1);
      var offset = (first.getDay() + 6) % 7;               // Monday-first
      var start = new Date(first); start.setDate(1 - offset);
      var t = today(), html = '';
      for (var i = 0; i < 42; i++) {
        var d = new Date(start); d.setDate(start.getDate() + i);
        var cls = 'dp-cell' + (d.getMonth() !== view.getMonth() ? ' out' : '') + (same(d, t) ? ' today' : '') +
                  (same(d, value) ? ' sel' : '') + (allowed(d) ? '' : ' disabled');
        html += '<button type="button" class="' + cls + '" data-date="' + iso(d) + '" tabindex="' + (same(d, value) ? 0 : -1) + '"' +
                (same(d, value) ? ' aria-selected="true"' : '') + '>' + d.getDate() + '</button>';
      }
      grid.innerHTML = html;
      pop.querySelector('.dp-today').disabled = !allowed(t);
    }
    function set(d, silent) {
      if (!d || !allowed(d)) return;
      value = d; view = new Date(d.getFullYear(), d.getMonth(), 1);
      paintLabel(); render();
      if (!silent) root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: iso(d), date: new Date(d) } }));
    }
    function open() {
      view = new Date(value.getFullYear(), value.getMonth(), 1); render();
      pop.hidden = false; root.classList.add('open');
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
      var sel = grid.querySelector('.sel'); if (sel) sel.focus({ preventScroll: true });
    }
    function close(focusTrigger) {
      if (pop.hidden) return;
      pop.hidden = true; root.classList.remove('open');
      if (trigger) { trigger.setAttribute('aria-expanded', 'false'); if (focusTrigger) trigger.focus(); }
    }

    if (trigger) {
      trigger.setAttribute('aria-haspopup', 'dialog'); trigger.setAttribute('aria-expanded', 'false');
      trigger.addEventListener('click', function () { pop.hidden ? open() : close(); });
    }
    pop.addEventListener('click', function (e) {
      var step = e.target.closest('.dp-arrow');
      if (step) { view.setMonth(view.getMonth() + (+step.dataset.step)); render(); return; }
      var cell = e.target.closest('.dp-cell');
      if (cell) { set(parse(cell.dataset.date)); close(true); return; }
      if (e.target.closest('.dp-today')) { set(today()); close(true); }
    });
    pop.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
      var cell = e.target.closest('.dp-cell'); if (!cell) return;
      var move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!move) return;
      e.preventDefault();
      var d = parse(cell.dataset.date); d.setDate(d.getDate() + move);
      if (d.getMonth() !== view.getMonth()) { view = new Date(d.getFullYear(), d.getMonth(), 1); render(); }
      var next = grid.querySelector('[data-date="' + iso(d) + '"]'); if (next) next.focus();
    });
    document.addEventListener('click', function (e) { if (!root.contains(e.target)) close(); });

    paintLabel();
    root.datepicker = {
      get value() { return iso(value); },
      set value(v) { set(parse(v), true); },
      open: open, close: close
    };
    return root.datepicker;
  }

  function initAll(scope) { [].forEach.call((scope || document).querySelectorAll('[data-datepicker]'), init); }
  window.MeridianDatepicker = { init: init, initAll: initAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { initAll(); });
  else initAll();
})();
