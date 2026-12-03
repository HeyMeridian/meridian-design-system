(function () {
  'use strict';

  const format = MeridianFormat;
  const byId = (id) => document.getElementById(id);
  const sessions = [
    { id: 'f04', name: 'Training F04', type: 'training', day: 25, duration: 88, players: 22, status: 'Published' },
    { id: 'f03', name: 'Training F03', type: 'training', day: 24, duration: 88, players: 22, intensity: 86, highSpeed: 412 },
    { id: 'away', name: 'Match · Away', type: 'match', day: 21, duration: 96, players: 16, intensity: 112, highSpeed: 690, status: 'Reviewed' },
    { id: 'activation', name: 'Activation', type: 'training', day: 20, duration: 45, players: 20, intensity: 62, highSpeed: 120, status: 'Reviewed' },
    { id: 'f02', name: 'Tactical F02', type: 'training', day: 19, duration: 70, players: 22, intensity: 78, highSpeed: 310, status: 'Reviewed' },
    { id: 'f01', name: 'Intensive F01', type: 'training', day: 18, duration: 90, players: 21, intensity: 98, highSpeed: 520, status: 'Reviewed' },
    { id: 'recovery', name: 'Recovery', type: 'training', day: 15, duration: 35, players: 14, intensity: 41, highSpeed: 20, status: 'Reviewed' },
    { id: 'home', name: 'Match · Home', type: 'match', day: 14, duration: 95, players: 16, intensity: 108, highSpeed: 650, status: 'Reviewed' }
  ];
  const dailyLoad = {
    2: 300, 3: 560, 4: 720, 5: 480, 6: 320, 7: 950, 8: 290, 10: 310, 11: 600,
    12: 760, 13: 520, 14: 970, 15: 330, 17: 300, 18: 780, 19: 540, 20: 320,
    21: 990, 23: 310, 24: 640, 25: 620
  };
  const drills = [
    { name: 'Warm-up', minutes: 12, intensity: 62, demand: [52, 20, 18, 58], time: 1, zones: [[0.35, 0.30], [0.35, 0.70], [0.50, 0.50]] },
    { name: 'Passing combinations', minutes: 12, intensity: 58, demand: [45, 12, 8, 70], time: 192, zones: [[0.30, 0.30], [0.45, 0.62], [0.60, 0.35]] },
    { name: 'Rondo 6v2', minutes: 14, intensity: 54, demand: [40, 8, 5, 96], time: 480, zones: [[0.35, 0.50], [0.65, 0.50]] },
    { name: 'Hexagon possession', minutes: 16, intensity: 82, demand: [74, 48, 40, 92], time: 1177, zones: [[0.50, 0.50], [0.42, 0.35], [0.58, 0.65]] },
    { name: 'Small-sided game', minutes: 22, intensity: 108, demand: [118, 92, 96, 112], time: 1800, zones: [[0.50, 0.48], [0.66, 0.30], [0.34, 0.66], [0.78, 0.58]] },
    { name: 'Finishing', minutes: 12, intensity: 46, demand: [38, 44, 52, 50], time: 2815, zones: [[0.86, 0.50], [0.72, 0.40], [0.72, 0.62]] }
  ];
  const squadGroups = { all: 'Whole squad', defence: 'Defenders', midfield: 'Midfielders', attack: 'Attackers' };
  const layers = { occupancy: 'Occupancy', speed: 'High-speed', acceleration: 'Acceleration / deceleration' };
  const players = [
    [7, 'N. Varga', 'attack'], [10, 'D. Ferrin', 'midfield'], [13, 'T. Lindqvist', 'defence'],
    [4, 'R. Calder', 'defence'], [8, 'O. Brandt', 'midfield'], [11, 'K. Ilunga', 'attack'],
    [3, 'M. Sato', 'defence'], [21, 'J. Akande', 'attack']
  ];
  const categories = { data: 'Data check', staff: 'Staff focus', tactical: 'Tactical' };
  const flags = [
    { id: 'p13', name: 'Hard stop', shirt: 13, category: 'data', drill: 4, time: 2050, metric: 'Deceleration', unit: 'm/s²', peak: -5.8 },
    { id: 'p7', name: 'Sprint peak', shirt: 7, category: 'staff', drill: 4, time: 2485, metric: 'Speed', unit: 'km/h', peak: 31.4 },
    { id: 'p21', name: 'Contact', shirt: 21, category: 'tactical', drill: 5, time: 2970, metric: 'Impact', unit: 'g', peak: 4.2 },
    { id: 'p4', name: 'Signal drop', shirt: 4, category: 'data', drill: 3, time: 1442, metric: 'Signal gap', unit: 's', peak: 2.1 },
    { id: 'p10', name: 'Press trigger', shirt: 10, category: 'tactical', drill: 2, time: 740, metric: 'Acceleration', unit: 'm/s²', peak: 6.1 },
    { id: 'p8', name: 'Recovery run', shirt: 8, category: 'staff', drill: 4, time: 2268, metric: 'Speed', unit: 'km/h', peak: 29.8 }
  ];
  const verdicts = {
    confirm: { label: 'Confirmed', tone: 'plan' },
    correct: { label: 'Corrected', tone: 'partial' },
    dismiss: { label: 'Dismissed', tone: 'neutral' }
  };
  const f03 = 'pitch.html?session=f03';
  const reviewUrl = f03 + '&view=review';
  const storageKey = 'meridian.pitch-example.v1';
  const footageDuration = 3355;
  const query = new URLSearchParams(location.search);
  const session = sessions.find((entry) => entry.id === query.get('session'));
  const view = !session ? 'index' : session.id === 'f03' && query.get('view') === 'review' ? 'review' : 'session';
  const form = byId('verdict-form');
  const timeInput = byId('corrected-time');
  const categoryInput = byId('corrected-category');
  const noteInput = byId('corrected-note');

  let temporaryReviews;
  let reviews = readReviews();
  let typeFilter = 'all';
  let categoryFilter = 'all';
  let drillIndex = 4;
  let layer = 'occupancy';
  let group = 'all';
  let selected = flags.find((flag) => flag.id === query.get('flag')) || flags[0];

  function date(day) {
    return '2026-11-' + String(day).padStart(2, '0');
  }

  function footageAt(seconds) {
    return 'https://www.youtube.com/watch?v=KvOSU9yojek&t=' + seconds + 's';
  }

  function badge(label, tone) {
    return '<span class="badge ' + tone + '">' + label + '</span>';
  }

  function chip(value, label, active) {
    return '<button class="fchip' + (active ? ' active' : '') + '" type="button" data-value="' + value
      + '" aria-pressed="' + active + '">' + label + '</button>';
  }

  function chips(mount, options, active) {
    mount.innerHTML = Object.entries(options).map(([value, label]) => chip(value, label, value === active)).join('');
  }

  function bindChips(id, change) {
    const container = byId(id);
    container.addEventListener('click', (event) => {
      const button = event.target.closest('[data-value]');
      if (!button || button.getAttribute('aria-pressed') === 'true') return;
      change(button.dataset.value);
      container.querySelector('[aria-pressed="true"]')?.focus();
    });
  }

  function readReviews() {
    if (temporaryReviews) return temporaryReviews;
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || {};
    } catch (error) {
      return {};
    }
  }

  function historyFor(flag) {
    return reviews[flag.id] || [];
  }

  function latest(flag) {
    return historyFor(flag).at(-1);
  }

  function details(flag) {
    return historyFor(flag).findLast((entry) => entry.choice === 'correct') || flag;
  }

  function flagStatus(flag) {
    const review = latest(flag);
    return review ? badge(verdicts[review.choice].label, verdicts[review.choice].tone) : badge('Needs review', 'review');
  }

  function flagTitle(flag) {
    return format.shirt(flag.shirt) + ' ' + flag.name;
  }

  function flagMeta(flag) {
    const { category, time } = details(flag);
    return format.join(categories[category], drills[flag.drill].name, format.clock(time));
  }

  function sessionStatus(entry) {
    if (entry.status) return badge(entry.status, entry.status === 'Reviewed' ? 'plan' : 'neutral');
    return flags.every(latest) ? badge('Reviewed', 'plan') : badge('Needs review', 'review');
  }

  function stat(label, value) {
    return '<div class="card stack tight"><span class="eyebrow">' + label
      + '</span><strong class="title num">' + value + '</strong></div>';
  }

  function barChart(container, entries, max, highlighted) {
    container.innerHTML = entries.map(({ label, value, unit, offset }, index) => {
      const amount = format.unit(value, unit, { dp: Number.isInteger(value) ? 0 : 1 });
      const hint = format.join(label, amount);
      const tone = value === null ? ' nodata' : index === highlighted ? ' active' : '';
      const height = value === null ? 0 : Math.abs(value) / max * 108;
      return '<div class="bar' + tone + '" data-tip="' + hint + '"><span class="bar-val">' + amount
        + '</span><span class="bar-col" style="height:' + height + 'px"></span><span class="bar-lbl"><b>'
        + (offset ?? label) + '</b></span></div>';
    }).join('');
  }

  function renderIndex() {
    const ranges = [[2, 8], [9, 15], [16, 22], [23, 29]];
    const weeks = ranges.map(([start, end]) => ({
      label: format.dateRange(date(start), date(end)),
      value: Object.entries(dailyLoad).filter(([day]) => Number(day) >= start && Number(day) <= end)
        .reduce((sum, [, load]) => sum + load, 0),
      unit: 'AU'
    }));
    barChart(byId('monthly-load'), weeks, Math.max(...weeks.map((week) => week.value)));
    renderSessionList();
  }

  function renderSessionList() {
    chips(byId('session-filters'), { all: 'All', training: 'Training', match: 'Match' }, typeFilter);
    const visible = sessions.filter((entry) => typeFilter === 'all' || entry.type === typeFilter);
    byId('session-count').textContent = format.num(visible.length) + ' sessions';
    byId('session-list').innerHTML = visible.map((entry) => (
      '<tr><th scope="row"><a class="link" href="pitch.html?session=' + entry.id + '">' + entry.name + '</a></th><td>'
      + format.date(date(entry.day), 'short') + '</td><td>' + format.minutes(entry.duration) + '</td><td>'
      + format.num(entry.players) + '</td><td>' + format.unit(entry.intensity, 'm/min') + '</td><td>'
      + format.unit(entry.highSpeed, 'm') + '</td><td>' + sessionStatus(entry) + '</td></tr>'
    )).join('');
  }

  function renderSession() {
    byId('session-status').innerHTML = sessionStatus(session);
    byId('session-summary').innerHTML = stat('Duration', format.minutes(session.duration))
      + stat('Players', format.num(session.players))
      + stat('Intensity', format.unit(session.intensity, 'm/min'))
      + stat('High-speed distance', format.unit(session.highSpeed, 'm'));
    byId('analytics').hidden = session.id !== 'f03';
    byId('session-empty').hidden = session.id === 'f03';
    byId('page-actions').hidden = session.id !== 'f03';
    byId('weekly-plan-link').hidden = session.id !== 'f04';
    if (session.id !== 'f03') return;
    renderDrill();
    byId('session-moments').innerHTML = [...flags].sort((first, second) => details(first).time - details(second).time)
      .map((flag) => (
        '<div class="review-row pitch-review-row"><div class="rr-body toolbar"><div><div class="rr-title">'
        + flagTitle(flag) + ' ' + flagStatus(flag) + '</div><div class="rr-meta">' + flagMeta(flag)
        + '</div></div><a class="btn sm" href="' + reviewUrl.replace('&', '&amp;') + '&amp;flag=' + flag.id
        + '"><i class="ph ph-play" aria-hidden="true"></i>Open review</a></div></div>'
      )).join('');
  }

  function renderDrill() {
    const drill = drills[drillIndex];
    chips(byId('drill-filters'), drills.map(({ name }) => name), String(drillIndex));
    chips(byId('layer-filters'), layers, layer);
    chips(byId('squad-filters'), squadGroups, group);
    byId('drill-title').textContent = drill.name;
    byId('chapter').href = footageAt(drill.time);
    byId('drill-metrics').innerHTML = stat('Duration', format.minutes(drill.minutes))
      + stat('Intensity', format.unit(drill.intensity, 'm/min'))
      + drill.demand.map((value, index) => stat(
        ['Distance', 'High-speed', 'Sprints', 'Accel / decel'][index] + ' of match demand', format.pct(value)
      )).join('');
    byId('player-split').innerHTML = players.map(([shirt, name, position], index) => {
      if (group !== 'all' && position !== group) return '';
      const intensity = Math.round(drill.intensity * (1.18 - index * 0.04 + 0.05 * Math.sin(index * 2 + drillIndex + 1)));
      return '<tr><th scope="row"><a class="link" href="players.html?player=' + shirt + '">'
        + format.shirt(shirt) + ' ' + name + '</a></th><td>'
        + format.unit(intensity, 'm/min') + '</td></tr>';
    }).join('');
    renderZones(drill);
  }

  function renderZones(drill) {
    const columns = ['Defensive third', 'Middle third', 'Attacking third'];
    const rows = ['Left', 'Centre', 'Right'];
    const shift = { all: 0, defence: -0.16, midfield: 0, attack: 0.16 }[group];
    const spread = { occupancy: 0.07, speed: 0.035, acceleration: 0.02 }[layer];
    const cells = rows.map((_, row) => columns.map((_, column) => drill.zones.reduce((value, [x, y], index) => {
      const dx = (column + 0.5) / 3 - x - shift;
      const dy = (row + 0.5) / 3 - y;
      const weight = layer === 'speed' ? x : layer === 'acceleration' ? 1 / (1 + index) : 1;
      return value + weight * Math.exp(-(dx * dx + dy * dy) / spread);
    }, 0)));
    const max = Math.max(...cells.flat());
    byId('pitch-zones').innerHTML = '<table class="heatmap" aria-label="' + layers[layer] + ' index from 0 to 100 · '
      + squadGroups[group] + '"><thead><tr><th scope="col">Lane</th>'
      + columns.map((heading) => '<th scope="col">' + heading + '</th>').join('') + '</tr></thead><tbody>'
      + rows.map((label, row) => '<tr><th class="h-row" scope="row">' + label + '</th>' + cells[row].map((value) => {
        const score = Math.round(value / max * 100);
        return '<td class="cell h' + Math.min(8, 1 + Math.floor(score / 13)) + '">' + format.num(score) + '</td>';
      }).join('') + '</tr>').join('') + '</tbody></table>';
  }

  function renderQueue() {
    chips(byId('review-filters'), { all: 'All', ...categories }, categoryFilter);
    const visible = flags.filter((flag) => categoryFilter === 'all' || details(flag).category === categoryFilter);
    if (!visible.includes(selected)) selected = visible[0];
    const awaiting = visible.filter((flag) => !latest(flag)).length;
    byId('queue-count').textContent = format.num(awaiting) + ' pending';
    byId('queue').innerHTML = visible.map((flag) => (
      '<div class="review-row pitch-review-row"><div class="rr-body stack tight"><div class="rr-title">'
      + flagTitle(flag) + ' ' + flagStatus(flag) + '</div><div class="rr-meta">' + flagMeta(flag)
      + '</div><div><button type="button" class="btn sm ghost" data-flag="' + flag.id + '" aria-label="Review '
      + flagTitle(flag) + '" aria-pressed="' + (flag === selected) + '">View event</button></div></div></div>'
    )).join('') || '<div class="empty sm"><span class="empty-title">No flags in this category</span></div>';
    byId('verdict-form').closest('section').hidden = !selected;
  }

  function renderEvent() {
    if (!selected) return;
    const existing = latest(selected);
    const source = details(selected);
    byId('event-title').textContent = flagTitle(selected);
    byId('event-meta').textContent = flagMeta(selected);
    byId('event-status').innerHTML = flagStatus(selected);
    byId('open-clip').href = footageAt(source.time);
    const signal = [0.31, 0.38, 0.34, 0.48, 0.64, 1, 0.71, 0.51, 0.42, 0.40, 0.39];
    const trace = signal.map((ratio, i) => ({
      label: format.clock(selected.time + i - 5),
      offset: format.delta(i - 5, 's'),
      value: selected.id === 'p4' && i === 5 ? null : Math.round(selected.peak * ratio * 10) / 10,
      unit: selected.unit
    }));
    barChart(byId('trace'), trace, Math.abs(selected.peak), 5);
    byId('trace-note').textContent = format.join(
      selected.metric, format.unit(selected.peak, selected.unit, { dp: 1 }),
      'Recorded at ' + format.clock(selected.time), selected.peak < 0 ? 'Bar height shows magnitude' : null
    );
    form.reset();
    form.elements.verdict.value = existing?.choice || '';
    timeInput.value = format.clock(source.time);
    timeInput.setCustomValidity('');
    noteInput.value = source.note || '';
    noteInput.setCustomValidity('');
    MeridianDropdown.init(categoryInput).value = source.category;
    byId('verdict-status').textContent = existing ? 'Latest verdict: ' + verdicts[existing.choice].label : 'Awaiting verification';
    updateFields();
    renderAudit();
  }

  function updateFields() {
    const choice = form.elements.verdict.value;
    byId('correction').hidden = choice !== 'correct';
    timeInput.disabled = choice !== 'correct';
    noteInput.disabled = choice !== 'correct';
    byId('save-verdict').disabled = !choice;
  }

  function renderAudit() {
    const list = byId('audit');
    list.replaceChildren();
    const addEntry = (value) => {
      const item = document.createElement('li');
      item.textContent = value;
      list.append(item);
    };
    addEntry(format.join(format.clock(selected.time), 'Flag raised', categories[selected.category]));
    historyFor(selected).forEach((entry) => addEntry(format.join(
      format.date(entry.savedAt, 'short'), format.time(entry.savedAt), verdicts[entry.choice].label,
      entry.choice === 'correct' ? format.join(categories[entry.category], format.clock(entry.time), entry.note) : null
    )));
  }

  bindChips('session-filters', (value) => { typeFilter = value; renderSessionList(); });
  bindChips('drill-filters', (value) => { drillIndex = Number(value); renderDrill(); });
  bindChips('layer-filters', (value) => { layer = value; renderDrill(); });
  bindChips('squad-filters', (value) => { group = value; renderDrill(); });
  bindChips('review-filters', (value) => {
    categoryFilter = value;
    const previous = selected;
    renderQueue();
    if (previous !== selected) renderEvent();
  });

  byId('queue').addEventListener('click', (event) => {
    const button = event.target.closest('[data-flag]');
    if (!button || button.dataset.flag === selected?.id) return;
    selected = flags.find((flag) => flag.id === button.dataset.flag);
    renderQueue();
    renderEvent();
    byId('queue').querySelector('[aria-pressed="true"]').focus();
  });

  form.addEventListener('change', updateFields);
  timeInput.addEventListener('input', () => timeInput.setCustomValidity(''));
  noteInput.addEventListener('input', () => noteInput.setCustomValidity(''));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const choice = form.elements.verdict.value;
    if (!choice || !selected) return;
    const entry = { choice, savedAt: new Date().toISOString() };
    if (choice === 'correct') {
      const [minutes, seconds] = timeInput.value.split(':').map(Number);
      const time = minutes * 60 + seconds;
      timeInput.setCustomValidity(time > footageDuration ? 'Enter a time at or before 55:55' : '');
      const note = noteInput.value.trim();
      noteInput.setCustomValidity(note ? '' : 'Enter a correction note');
      if (!form.reportValidity()) return;
      Object.assign(entry, { time, category: categoryInput.dropdown.value, note });
    }
    const current = readReviews();
    reviews = { ...current, [selected.id]: [...(current[selected.id] || []), entry] };
    let saved = true;
    try {
      localStorage.setItem(storageKey, JSON.stringify(reviews));
      temporaryReviews = undefined;
    } catch (error) {
      saved = false;
      temporaryReviews = reviews;
    }
    if (categoryFilter !== 'all' && details(selected).category !== categoryFilter) categoryFilter = 'all';
    renderQueue();
    renderEvent();
    MeridianToast.show(saved ? 'Verdict saved' : 'Verdict retained for this visit only', { type: saved ? 'success' : 'info' });
  });

  if (session) {
    byId('back').hidden = false;
    byId('back').href = view === 'review' ? f03 : 'pitch.html';
    byId('back').querySelector('span').textContent = view === 'review' ? session.name : 'Pitch sessions';
    byId('title').textContent = view === 'review' ? 'Video review' : session.name;
    byId('subtitle').textContent = format.join(view === 'review' ? session.name : null, format.date(date(session.day), 'short'));
  } else {
    byId('subtitle').textContent = 'Browse training and match sessions.';
  }
  document.title = byId('title').textContent + ' · Meridian';
  byId(view).hidden = false;
  if (view === 'index') renderIndex();
  if (view === 'session') renderSession();
  if (view === 'review') {
    renderQueue();
    renderEvent();
  }
})();
