(function () {
  'use strict';

  const format = MeridianFormat;
  const byId = (id) => document.getElementById(id);
  const plan = {
    rec: { day: 0, kind: 'Recovery', time: '10:00', name: 'Pool + mobility', venue: 'Aquatic centre', players: 22, load: 210, target: [150, 260], stage: 4, blocks: [['Pool', 25, 'Easy'], ['Mobility', 20, 'Flow']] },
    gymrec: { day: 0, kind: 'Gym', time: '11:30', name: 'Recovery gym', venue: 'Gym 1', players: 18, load: 120, target: [80, 160], stage: 4, report: 'gym.html?session=recovery', blocks: [['Bike', 15, 'Z1'], ['Core', 20, '3 × 8']] },
    f03: { day: 1, kind: 'Pitch', time: '10:30', name: 'Training F03', venue: 'Pitch 1', players: 22, load: 640, target: [560, 700], stage: 4, report: 'pitch.html?session=f03', blocks: [['Warm-up', 12, '62 m/min'], ['Passing', 12, '58 m/min'], ['Rondo 6v2', 14, '54 m/min'], ['Hexagon', 16, '82 m/min'], ['Small-sided', 22, '108 m/min'], ['Finishing', 12, '46 m/min']] },
    f04: { day: 2, kind: 'Pitch', time: '10:30', name: 'Training F04', venue: 'Pitch 2', players: 22, load: 620, target: [540, 680], stage: 1, report: 'pitch.html?session=f04', blocks: [['Activation', 15, '50 m/min'], ['Rondo 6v2', 15, '70 m/min'], ['8v8 + GK', 30, '98 m/min'], ['Finishing', 18, '45 m/min']] },
    gymlp: { day: 2, kind: 'Gym', time: '15:00', name: 'Lower power', venue: 'Gym 1', players: 20, load: 260, target: [220, 300], stage: 1, report: 'gym.html?session=power', blocks: [['Squat', 15, '4 × 5'], ['Nordic', 10, '3 × 4'], ['Jumps', 12, '4 × 3']] },
    f05: { day: 3, kind: 'Pitch', time: '10:30', name: 'Tactical F05', venue: 'Pitch 1', players: 20, load: 590, target: [420, 520], stage: 0, blocks: [['Warm-up', 15, '52 m/min'], ['Shape 11v0', 20, '40 m/min'], ['Set pieces', 20, '30 m/min'], ['9v9 press', 22, '102 m/min']] },
    gymup: { day: 3, kind: 'Gym', time: '14:30', name: 'Upper + core', venue: 'Gym 1', players: 20, load: 180, target: [150, 220], stage: 0, report: 'gym.html?session=upper', blocks: [['Press', 15, '4 × 6'], ['Pull', 15, '4 × 6'], ['Core', 10, '3 × 10']] },
    act: { day: 4, kind: 'Pitch', time: '11:00', name: 'Activation', venue: 'Pitch 2', players: 20, load: 300, target: [260, 340], stage: 0, blocks: [['Speed', 12, 'Sprints'], ['Rondo', 15, '65 m/min'], ['Set pieces', 18, '30 m/min']] },
    gymact: { day: 4, kind: 'Gym', time: '12:15', name: 'Primer', venue: 'Gym 2', players: 16, load: 80, target: [60, 120], stage: 0, report: 'gym.html?session=activation', blocks: [['Primer', 20, 'Light']] },
    match: { day: 5, kind: 'Match', time: '15:00', name: 'Match · Home', venue: 'Stadium', players: 20, load: 980, stage: 1, blocks: [['First half', 45, 'Match'], ['Second half', 45, 'Match']] }
  };
  const stages = [
    { label: 'Draft', tone: 'neutral', next: 'Publish session' },
    { label: 'Published', tone: 'neutral', next: 'Start session' },
    { label: 'In progress', tone: 'partial', next: 'Mark session complete' },
    { label: 'Completed', tone: 'plan', next: 'Close review' },
    { label: 'Reviewed', tone: 'plan' }
  ];
  const weeklyDates = Array.from({ length: 7 }, (_, index) => '2026-11-' + (23 + index));
  const sampleDate = '2026-11-25';
  const players = [
    { shirt: 13, name: 'T. Lindqvist', status: 'Full', median: 7.5, energy: [4, 4, 3, 3, 4, 4, 4], soreness: [2, 3, 4, 3, 2, 2, 2], sleep: [7.6, 7.1, 6.4, 7.2, 7.8, 8.0, 7.4], load: [2050, 2240, 2160, 2390, 2260, 2420], deviation: 6, availability: 'FFFFF' },
    { shirt: 10, name: 'D. Ferrin', status: 'Full', median: 7.9, energy: [4, 5, 4, 4, 5, 5, 5], soreness: [2, 2, 2, 1, 1, 2, 1], sleep: [7.8, 8.2, 7.9, 8.0, 7.6, 8.3, 8.1], load: [2310, 2280, 2400, 2350, 2290, 2440], deviation: 4, availability: 'FFFFF' },
    { shirt: 7, name: 'N. Varga', status: 'Modified', median: 7.3, energy: [4, 3, 3, 2, 3, 3, 3], soreness: [2, 3, 3, 4, 4, 4, 4], sleep: [7.0, 6.8, 6.1, 6.6, 6.4, 6.0, 6.2], load: [2180, 2260, 2350, 2420, 2390, 2810], deviation: 18, availability: 'FFMMM' },
    { shirt: 4, name: 'R. Calder', status: 'Full', median: 7.6, energy: [4, 4, 4, 4, 3, 4, 4], soreness: [2, 2, 3, 2, 2, 2, 2], sleep: [7.5, 7.7, 7.9, 7.4, 7.6, 7.8, 7.8], load: [2200, 2150, 2240, 2190, 2210, 2160], deviation: -3, availability: 'FFFFF' },
    { shirt: 3, name: 'M. Sato', status: 'Modified', median: 7.4, energy: [4, 4, 3, 3, 3, 3, 3], soreness: [2, 2, 3, 3, 3, 3, 3], sleep: [7.4, 7.2, 7.0, 6.9, 7.1, 7.3, 7.0], load: [2240, 2300, 2180, 2260, 2120, 2380], deviation: 9, availability: 'MMMFF' },
    { shirt: 21, name: 'J. Akande', status: 'Rehab', median: 7.7, energy: [3, 3, 3, 3, 4, 3, 3], soreness: [4, 4, 3, 3, 3, 3, 3], sleep: [7.5, 7.8, 7.4, 7.6, 7.9, 7.7, 7.6], load: [1900, 1200, 900, 1100, 1300, 1450], deviation: -8, availability: 'XXXMM' }
  ];
  const availability = { F: ['Full', 'full'], M: ['Modified', 'mod'], X: ['Unavailable', 'out'] };
  const statusTone = { Full: 'full', Modified: 'mod', Rehab: 'out' };
  const key = 'meridian.weekly-plan.v1';
  const params = new URLSearchParams(location.search);
  const requestedSession = params.get('session');
  const isReadiness = params.get('view') === 'readiness';
  let selectedSession = Object.hasOwn(plan, requestedSession) ? requestedSession : 'f05';
  let selectedDay = plan[selectedSession].day;
  let selectedPlayer = players.find(({ shirt }) => Number(params.get('player')) === shirt) || players[0];
  let draftState;
  let renderedStage;

  function badge(label, tone) {
    return '<span class="badge ' + tone + '">' + label + '</span>';
  }

  function readStages() {
    if (draftState) return draftState;
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch (error) {
      return {};
    }
  }

  function stageOf(id, state) {
    return Number.isInteger(state[id]) && stages[state[id]] ? state[id] : plan[id].stage;
  }

  function pill(label, value) {
    return '<div class="card stack tight"><span class="eyebrow">' + label + '</span><strong class="title num">' + value + '</strong></div>';
  }

  function barChart(mount, entries, max, selected, decimals = 0) {
    mount.innerHTML = entries.map(({ label, value, unit }, index) => (
      '<div class="bar' + (value === null ? ' nodata' : index === selected ? ' active' : '') + '" data-tip="'
      + label + ' · ' + format.unit(value, unit, { dp: decimals }) + '"><span class="bar-val">'
      + format.num(value, { dp: decimals }) + '</span><span class="bar-col" style="height:'
      + (value || 0) / max * 108 + 'px"></span><span class="bar-lbl"><b>' + label + '</b></span></div>'
    )).join('');
  }

  function renderPlan() {
    const saved = readStages();
    const entries = Object.entries(plan);
    byId('day-filters').innerHTML = weeklyDates.map((date, index) => {
      const current = index === selectedDay;
      return '<button type="button" class="tab' + (current ? ' active' : '') + '" data-day="' + index
        + '" aria-pressed="' + current + '">' + format.date(date, 'short') + '</button>';
    }).join('');
    byId('day-sessions').innerHTML = entries.filter(([, item]) => item.day === selectedDay).map(([id, item]) => {
      const active = id === selectedSession;
      const stage = stages[stageOf(id, saved)];
      return '<button class="btn' + (active ? ' is-hover' : '') + '" type="button" data-session="' + id
        + '" aria-pressed="' + active + '">' + item.time + ' · ' + item.name + ' ' + badge(stage.label, stage.tone) + '</button>';
    }).join('');
    const visible = Boolean(selectedSession);
    byId('design').hidden = !visible;
    byId('target-panel').hidden = !visible;
    byId('off-day').hidden = visible;
    if (visible) renderSession(plan[selectedSession], stageOf(selectedSession, saved));
    const dates = weeklyDates.map((date, index) => ({
      label: format.date(date, 'short'),
      value: entries.reduce((total, [, item]) => total + (item.day === index ? item.load : 0), 0) || null,
      unit: 'AU'
    }));
    barChart(byId('week-load'), dates, Math.max(...dates.map(({ value }) => value || 0)), selectedDay);
  }

  function renderSession(item, stage) {
    renderedStage = stage;
    byId('design-title').textContent = item.name;
    byId('session-meta').textContent = format.join(item.kind, format.date(weeklyDates[item.day], 'short'),
      item.time, item.venue, format.num(item.players) + ' players');
    const report = byId('session-report');
    report.hidden = !item.report;
    if (item.report) report.href = item.report;
    const next = byId('advance');
    next.hidden = !stages[stage].next;
    next.textContent = stages[stage].next || '';
    byId('session-stages').innerHTML = stages.map((step, index) => '<li' + (index === stage ? ' aria-current="step"' : '')
      + '>' + badge(step.label, index === stage ? step.tone : 'neutral') + '</li>').join('');
    byId('blocks').innerHTML = item.blocks.map(([name, duration, target]) =>
      '<tr><th scope="row">' + name + '</th><td>' + format.minutes(duration) + '</td><td>' + target + '</td></tr>'
    ).join('');
    byId('block-time').textContent = 'Total block time ' + format.minutes(item.blocks.reduce((total, block) => total + block[1], 0));
    byId('target-load').textContent = format.unit(item.load, 'AU');
    const [low, high] = item.target || [];
    byId('target-range').textContent = item.target
      ? 'Target ' + format.num(low) + '–' + format.unit(high, 'AU') : 'Match day';
    let label = 'Within target';
    let tone = 'plan';
    if (item.load > high) { label = 'Above target'; tone = 'review'; }
    if (item.load < low) { label = 'Below target'; tone = 'partial'; }
    byId('target-status').innerHTML = item.target ? badge(label, tone) : '';
  }

  function renderReadiness() {
    const player = selectedPlayer;
    const days = Array.from({ length: 7 }, (_, index) => '2026-11-' + (19 + index));
    byId('player-filters').innerHTML = players.map((entry) => {
      const current = entry === player;
      return '<button class="fchip' + (current ? ' active' : '') + '" type="button" data-player="' + entry.shirt
        + '" aria-pressed="' + current + '">' + format.shirt(entry.shirt) + ' ' + entry.name + '</button>';
    }).join('');
    byId('inputs-title').textContent = 'Pre-training check-in · ' + player.name;
    byId('input-status').innerHTML = badge(player.status, statusTone[player.status]);
    byId('player-inputs').innerHTML = pill('Sleep', format.unit(player.sleep.at(-1), 'h', { dp: 1 }))
      + pill('Energy', format.num(player.energy.at(-1)) + ' / 5')
      + pill('Soreness', format.num(player.soreness.at(-1)) + ' / 5');
    byId('player-profile').href = 'players.html?player=' + player.shirt;
    byId('wellness').innerHTML = days.map((date, index) => '<tr><th scope="row">' + format.date(date, 'short')
      + '</th><td>' + format.num(player.energy[index]) + '</td><td>' + format.num(player.soreness[index]) + '</td></tr>').join('');
    byId('usual-sleep').textContent = 'Usual sleep ' + format.unit(player.median, 'h', { dp: 1 });
    barChart(byId('sleep-chart'), player.sleep.map((value, index) => ({
      label: format.date(days[index], 'day'), value, unit: 'h'
    })), 10, 6, 1);
    const mean = player.load.slice(1, 5).reduce((total, value) => total + value, 0) / 4;
    byId('average-load').textContent = 'Prior 4-week average ' + format.unit(mean, 'AU');
    barChart(byId('readiness-load'), player.load.map((value, index) => ({
      label: 'Week ' + format.num(index + 1), value, unit: 'AU'
    })), 3000, 5);
  }

  function renderReadinessOverview() {
    byId('availability-columns').innerHTML = '<tr><th scope="col">Player</th>'
      + weeklyDates.slice(0, 5).map((date) => '<th scope="col">' + format.date(date, 'short') + '</th>').join('') + '</tr>';
    byId('availability-rows').innerHTML = players.map((player) => '<tr><th scope="row"><a class="link" href="players.html?player='
      + player.shirt + '">' + format.shirt(player.shirt) + ' ' + player.name + '</a></th>'
      + Array.from(player.availability, (code) => '<td>' + badge(...availability[code]) + '</td>').join('') + '</tr>').join('');
    byId('deviation').innerHTML = players.map(({ shirt, name, deviation }) => '<div class="toolbar"><a class="link" href="players.html?player='
      + shirt + '">' + name + '</a>' + badge(format.delta(deviation, '%'), Math.abs(deviation) > 10 ? 'warning' : 'neutral') + '</div>').join('');
    byId('recovery-stages').innerHTML = [
      ['Rehab', 'Completed ' + format.date('2026-11-02', 'day'), 'plan'],
      ['Individual', 'Completed ' + format.date('2026-11-16', 'day'), 'plan'],
      ['Modified team', 'Current', 'partial'],
      ['Full training', 'Planned', 'neutral'],
      ['Competition', 'Planned', 'neutral']
    ].map(([label, status, tone]) => '<li class="card stack tight"' + (status === 'Current' ? ' aria-current="step"' : '')
      + '><span>' + label + '</span>' + badge(status, tone) + '</li>').join('');
  }

  byId('day-filters').addEventListener('click', (event) => {
    const button = event.target.closest('[data-day]');
    if (!button || Number(button.dataset.day) === selectedDay) return;
    selectedDay = Number(button.dataset.day);
    selectedSession = Object.keys(plan).find((id) => plan[id].day === selectedDay);
    renderPlan();
    byId('day-filters').querySelector('[aria-pressed="true"]').focus();
  });

  byId('day-sessions').addEventListener('click', (event) => {
    const button = event.target.closest('[data-session]');
    if (!button || button.dataset.session === selectedSession) return;
    selectedSession = button.dataset.session;
    renderPlan();
    byId('day-sessions').querySelector('[aria-pressed="true"]').focus();
  });

  byId('advance').addEventListener('click', () => {
    if (!selectedSession) return;
    const saved = readStages();
    const current = stageOf(selectedSession, saved);
    if (current !== renderedStage || !stages[current].next) {
      renderPlan();
      return;
    }
    const updated = { ...saved, [selectedSession]: current + 1 };
    let persisted = true;
    try {
      localStorage.setItem(key, JSON.stringify(updated));
      draftState = undefined;
    } catch (error) {
      persisted = false;
      draftState = updated;
    }
    renderPlan();
    if (byId('advance').hidden) byId('day-sessions').querySelector('[aria-pressed="true"]').focus();
    MeridianToast.show(persisted ? 'Session updated' : 'Change retained for this visit only', { type: persisted ? 'success' : 'info' });
  });

  byId('player-filters').addEventListener('click', (event) => {
    const button = event.target.closest('[data-player]');
    if (!button || Number(button.dataset.player) === selectedPlayer.shirt) return;
    selectedPlayer = players.find(({ shirt }) => shirt === Number(button.dataset.player));
    const url = new URL(location.href);
    url.searchParams.set('player', selectedPlayer.shirt);
    history.replaceState(null, '', url);
    renderReadiness();
    byId('player-filters').querySelector('[aria-pressed="true"]').focus();
  });

  window.addEventListener('storage', (event) => {
    if (!isReadiness && !draftState && (event.key === key || event.key === null)) renderPlan();
  });

  const active = byId(isReadiness ? 'readiness-nav' : 'plan-nav');
  active.classList.add('active');
  active.setAttribute('aria-current', 'page');
  byId('page-title').textContent = isReadiness ? 'Readiness' : 'Weekly plan';
  byId('page-subtitle').textContent = isReadiness ? format.date(sampleDate, 'long')
    : format.dateRange(weeklyDates[0], weeklyDates.at(-1));
  byId(isReadiness ? 'readiness' : 'plan').hidden = false;
  if (isReadiness) {
    renderReadiness();
    renderReadinessOverview();
  } else {
    byId('match-demand').innerHTML = [[104, 112], [142, 158], [126, 138], [114, 121]].map(([training, match], index) =>
      '<tr><th scope="row">Block ' + format.num(index + 1) + '</th><td>' + format.num(training)
      + '</td><td>' + format.num(match) + '</td></tr>').join('');
    renderPlan();
  }
  document.title = byId('page-title').textContent + ' · Meridian';
})();
