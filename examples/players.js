(function () {
  'use strict';

  const format = MeridianFormat;
  const byId = (id) => document.getElementById(id);
  const roster = [
    { shirt: 1, name: 'E. Morrow', group: 'gk', position: 'Goalkeeper', availability: 'Full', readiness: 92, acwr: 0.98 },
    { shirt: 12, name: 'S. Haldane', group: 'gk', position: 'Goalkeeper', availability: 'Full', readiness: 88, acwr: 0.91 },
    { shirt: 4, name: 'R. Calder', group: 'def', position: 'Centre-back', availability: 'Full', readiness: 90, acwr: 1.02 },
    { shirt: 5, name: 'P. Novak', group: 'def', position: 'Centre-back', availability: 'Full', readiness: 86, acwr: 1.06 },
    { shirt: 13, name: 'T. Lindqvist', fullName: 'Tomas Lindqvist', group: 'def', position: 'Right-back', availability: 'Full', readiness: 84, acwr: 1.04 },
    { shirt: 3, name: 'M. Sato', group: 'def', position: 'Left-back', availability: 'Modified', readiness: 68, acwr: 1.31 },
    { shirt: 15, name: 'B. Oyelaran', group: 'def', position: 'Centre-back', availability: 'Full', readiness: 89, acwr: 0.95 },
    { shirt: 10, name: 'D. Ferrin', group: 'mid', position: 'Central midfield', availability: 'Full', readiness: 91, acwr: 1.08 },
    { shirt: 8, name: 'O. Brandt', group: 'mid', position: 'Central midfield', availability: 'Full', readiness: 87, acwr: 1.12 },
    { shirt: 6, name: 'A. Reyes', group: 'mid', position: 'Defensive midfield', availability: 'Full', readiness: 85, acwr: 0.99 },
    { shirt: 16, name: 'I. Kowal', group: 'mid', position: 'Attacking midfield', availability: 'Full', readiness: 90, acwr: 0.93 },
    { shirt: 7, name: 'N. Varga', group: 'att', position: 'Right wing', availability: 'Modified', readiness: 71, acwr: 1.38 },
    { shirt: 11, name: 'K. Ilunga', group: 'att', position: 'Left wing', availability: 'Full', readiness: 88, acwr: 1.05 },
    { shirt: 9, name: 'L. Dufour', group: 'att', position: 'Striker', availability: 'Full', readiness: 86, acwr: 1.01 },
    { shirt: 21, name: 'J. Akande', group: 'att', position: 'Striker', availability: 'Out', readiness: 32, acwr: 0.42 },
    { shirt: 19, name: 'F. Rossetti', group: 'att', position: 'Striker', availability: 'Full', readiness: 89, acwr: 0.97 }
  ];
  const positions = { all: 'All', gk: 'Goalkeepers', def: 'Defenders', mid: 'Midfielders', att: 'Attackers' };
  const availability = { Full: 'full', Modified: 'mod', Out: 'out' };
  const metrics = [
    { name: 'Distance', unit: 'm', max: 8000 },
    { name: 'High-speed distance', unit: 'm', max: 700 },
    { name: 'Sprints', unit: '', max: 16 },
    { name: 'Top speed', unit: 'km/h', max: 36, dp: 1 },
    { name: 'Accelerations and decelerations', unit: '', max: 75 },
    { name: 'Duels won', unit: '%', max: 70 }
  ];
  const performance = {
    13: { totals: [7350, 575, 12, 33.1, 61, 38], strengths: [84, 69, 76, 91], progressive: [4.6, 83], zones: [[0.62, 0.86], [0.82, 0.82], [0.35, 0.80]] },
    3: { totals: [7120, 548, 11, 32.0, 58, 41], strengths: [62, 82, 64, 65], progressive: [3.9, 61], zones: [[0.62, 0.14], [0.82, 0.18]] },
    15: { totals: [6480, 402, 8, 31.2, 49, 52], strengths: [48, 74, 40, 70], progressive: [2.4, 29], zones: [[0.30, 0.50], [0.42, 0.40]] },
    average: { totals: [6900, 470, 9, 31.5, 54, 44], strengths: [50, 50, 50, 50], progressive: [3.2, 50], zones: [[0.55, 0.15], [0.55, 0.85]] }
  };
  const references = {
    personal: { label: 'Lindqvist’s personal best', values: [7400, 590, 13, 33.4, 63, 40] },
    position: { label: 'Full-back average', values: performance.average.totals },
    match: { label: 'Match demand', values: [7800, 640, 14, 33.0, 66, 45] },
    target: { label: 'Lindqvist’s target', values: [7200, 550, 12, 32.5, 60, 45] }
  };
  const trends = {
    distance: { label: 'Distance', unit: 'm', values: [6100, 6400, 5900, 6800, 7000, 6600, 7200, 6900, 7400, 7100, 7600, 7350], range: [6200, 7000] },
    highSpeed: { label: 'High-speed distance', unit: 'm', values: [380, 410, 360, 450, 470, 430, 520, 480, 560, 530, 590, 575], range: [400, 520] },
    sprints: { label: 'Sprints', unit: '', values: [7, 8, 6, 9, 10, 8, 11, 10, 12, 11, 13, 12], range: [8, 11] }
  };
  const lifts = [
    { name: 'Back squat', observed: 142, target: 150, unit: 'kg', status: 'Verified', tone: 'plan' },
    { name: 'Romanian deadlift', observed: 128, target: 140, unit: 'kg', status: 'Verified', tone: 'plan' },
    { name: 'Nordic curl', observed: 6, target: 8, unit: 'reps', status: 'Flagged', tone: 'review' },
    { name: 'Copenhagen plank', observed: 38, target: 45, unit: 's', status: 'Observed', tone: 'neutral' }
  ];
  const goals = [
    { name: 'Repeat sprint capacity', due: '2026-12-09', progress: 70 },
    { name: 'Recovery runs after overlap', due: '2026-12-16', progress: 50 },
    { name: 'Hamstring robustness', due: '2026-12-30', progress: 30 }
  ];
  const speedZones = [
    ['Walk · 0–6 km/h', 33], ['Jog · 6–12 km/h', 29], ['Run · 12–19.8 km/h', 23],
    ['High-speed · 19.8–25.2 km/h', 10], ['Sprint · 25.2+ km/h', 5]
  ];
  const comparisonOptions = { 3: '#03 M. Sato', 15: '#15 B. Oyelaran', average: 'Full-back average' };
  const query = new URLSearchParams(location.search);
  const player = roster.find((entry) => entry.shirt === Number(query.get('player')));
  const view = query.get('view') === 'compare' ? 'compare' : player ? 'profile' : 'roster';
  let position = 'all';
  let reference = 'position';
  let trend = 'distance';
  let opponent = Object.hasOwn(comparisonOptions, query.get('against')) ? query.get('against') : '3';

  function chips(mount, options, selected) {
    mount.innerHTML = Object.entries(options).map(([value, label]) => {
      const active = value === selected;
      return '<button class="fchip' + (active ? ' active' : '') + '" type="button" data-value="' + value
        + '" aria-pressed="' + active + '">' + label + '</button>';
    }).join('');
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

  function badge(label, tone) {
    return '<span class="badge ' + tone + '">' + label + '</span>';
  }

  function cardMetric(label, value) {
    return '<div class="card stack tight"><span class="eyebrow">' + label
      + '</span><strong class="title num">' + value + '</strong></div>';
  }

  function stat(label, percent) {
    return '<div class="stack tight"><div class="toolbar"><span>' + label + '</span><strong class="num">'
      + format.pct(percent) + '</strong></div><div class="stat-track"><span class="stat-fill" style="width:'
      + percent + '%"></span></div></div>';
  }

  function renderRoster() {
    const search = byId('player-search');
    const term = search.value.trim().toLowerCase();
    const numberMatch = /^#?\d+$/.test(term);
    const visible = roster.filter((entry) => {
      const matchesPosition = position === 'all' || position === entry.group;
      const matchesSearch = numberMatch ? entry.shirt === Number(term.replace('#', ''))
        : (entry.fullName || entry.name).toLowerCase().includes(term) || entry.name.toLowerCase().includes(term);
      return matchesPosition && matchesSearch;
    });
    const labels = Object.fromEntries(Object.entries(positions).map(([group, label]) => [
      group, label + ' · ' + format.num(roster.filter((entry) => group === 'all' || entry.group === group).length)
    ]));
    chips(byId('position-filters'), labels, position);
    byId('roster-rows').innerHTML = visible.map((entry) => (
      '<tr><td data-sort="' + entry.name + '"><div class="cell-player"><span class="pc-ava" aria-hidden="true">'
      + format.shirt(entry.shirt).slice(1) + '</span><a class="link pc-name" href="players.html?player=' + entry.shirt
      + '">' + entry.name + '</a></div></td><td>' + entry.position + '</td><td>'
      + badge(entry.availability, availability[entry.availability]) + '</td><td class="num" data-sort="'
      + entry.readiness + '">' + format.pct(entry.readiness) + '</td><td class="num" data-sort="'
      + entry.acwr + '">' + format.num(entry.acwr, { dp: 2 }) + '</td></tr>'
    )).join('');
    MeridianTable.resort(byId('roster-table'));
    byId('roster-empty').hidden = visible.length > 0;
    byId('roster-table-wrap').hidden = visible.length === 0;
    byId('clear-filters').hidden = position === 'all' && !search.value;
    byId('result-count').textContent = format.num(visible.length) + (visible.length === 1 ? ' player' : ' players');
  }

  function metricValue(value, index) {
    return format.unit(value, metrics[index].unit, { dp: metrics[index].dp || 0 });
  }

  function renderProfile() {
    const data = performance[player.shirt];
    const detailed = player.shirt === 13;
    byId('profile-status').innerHTML = badge(player.availability, availability[player.availability]);
    byId('profile-summary').innerHTML = cardMetric('Readiness', format.pct(player.readiness))
      + cardMetric('ACWR', format.num(player.acwr, { dp: 2 }))
      + (data ? cardMetric('Top speed', metricValue(data.totals[3], 3)) : '')
      + (detailed ? cardMetric('Sessions in 28 days', format.num(14)) + cardMetric('Data coverage', format.pct(98)) : '');
    byId('profile-data').hidden = !data;
    byId('profile-empty').hidden = Boolean(data);
    byId('longitudinal').hidden = !detailed;
    if (data) {
      renderBenchmarks();
      byId('profile-zones').innerHTML = zoneTable(player.name, data.zones);
    }
    if (!detailed) return;
    renderTrend();
    byId('lifts').innerHTML = lifts.map(({ name, observed, target, unit, status, tone }) =>
      '<tr><th scope="row">' + name + '</th><td>' + format.unit(observed, unit) + '</td><td>'
      + format.unit(target, unit) + '</td><td>' + badge(status, tone) + '</td></tr>'
    ).join('');
    byId('goals').innerHTML = goals.map((goal) => '<div class="stack tight">'
      + stat(goal.name, goal.progress) + '<span class="muted">Due ' + format.date(goal.due, 'day') + '</span></div>').join('');
    byId('speed-zones').innerHTML = speedZones.map(([label, share]) => stat(label, share)).join('');
    byId('peer-metrics').innerHTML = [
      ['Progressive passes', 71], ['Crosses completed', 83], ['Recoveries', 64], ['Duel wins', 58], ['High-speed running', 88]
    ].map(([label, value]) => '<tr><th scope="row">' + label + '</th><td>' + format.num(value) + '</td></tr>').join('');
  }

  function renderBenchmarks() {
    const options = { position: references.position.label, match: references.match.label };
    if (player.shirt === 13) options.personal = references.personal.label;
    chips(byId('profile-refs'), options, reference);
    const values = performance[player.shirt].totals;
    byId('profile-benchmarks').innerHTML = metrics.map((metric, index) => {
      const actual = values[index];
      const benchmark = references[reference].values[index];
      const delta = format.delta((actual - benchmark) / benchmark * 100, '%');
      return '<div class="bench-row"><span class="b-label">' + metric.name + '</span><span class="b-val">'
        + metricValue(actual, index) + ' <span class="delta' + (actual < benchmark ? ' down' : '') + '">' + delta
        + '</span></span><div class="b-bar" data-tip="' + references[reference].label + ' · '
        + metricValue(benchmark, index) + '"><div class="b-fill" style="width:' + actual / metric.max * 100
        + '%"></div><div class="b-mark" style="left:' + benchmark / metric.max * 100 + '%"></div></div></div>';
    }).join('') + '<div class="bench-note">' + references[reference].label + ' · per 90 minutes</div>';
  }

  function renderTrend() {
    const series = trends[trend];
    chips(byId('trend-filters'), Object.fromEntries(Object.entries(trends).map(([key, metric]) => [key, metric.label])), trend);
    const max = Math.max(...series.values);
    const first = series.values[0];
    const last = series.values.at(-1);
    byId('trend-metric').textContent = format.join(series.label, series.unit ? series.unit + ' per session' : 'per session');
    byId('trend-change').textContent = format.join(format.unit(last, series.unit), format.delta((last - first) / first * 100, '%') + ' over six weeks');
    byId('trend-range').textContent = 'Reference range ' + series.range.map((value) =>
      format.unit(value, series.unit)).join(' – ');
    byId('trend-chart').innerHTML = series.values.map((value, index) => {
      const label = format.num(index + 1);
      return '<div class="bar' + (index === series.values.length - 1 ? ' active' : '') + '" data-tip="Session '
        + label + ' · ' + format.unit(value, series.unit) + '"><span class="bar-val">' + format.num(value)
        + '</span><span class="bar-col" style="height:' + value / max * 108 + 'px"></span><span class="bar-lbl"><b>'
        + label + '</b></span></div>';
    }).join('');
  }

  function zoneTable(name, centres) {
    const rows = ['Left', 'Centre', 'Right'];
    const columns = ['Defensive third', 'Middle third', 'Attacking third'];
    const weights = rows.map((_, row) => columns.map((_, column) => centres.reduce((value, [x, y], index) => {
      const dx = (column + 0.5) / 3 - x;
      const dy = (row + 0.5) / 3 - y;
      return value + Math.exp(-(dx * dx + dy * dy) / 0.04) / (1 + index * 0.3);
    }, 0)));
    const highest = Math.max(...weights.flat());
    return '<table class="heatmap" aria-label="' + name + ' movement index from 0 to 100"><thead><tr><th scope="col">Lane</th>'
      + columns.map((column) => '<th scope="col">' + column + '</th>').join('') + '</tr></thead><tbody>'
      + rows.map((row, index) => '<tr><th class="h-row" scope="row">' + row + '</th>' + weights[index].map((weight) => {
        const score = Math.round(weight / highest * 100);
        return '<td class="cell h' + Math.min(8, 1 + Math.floor(score / 13)) + '">' + format.num(score) + '</td>';
      }).join('') + '</tr>').join('') + '</tbody></table>';
  }

  function compareHeader(extra) {
    return '<tr><th scope="col">Metric</th><th class="num" scope="col"><a class="link" href="players.html?player=13">Lindqvist</a></th>'
      + '<th class="num" scope="col">' + (opponent === 'average' ? comparisonOptions.average
        : '<a class="link" href="players.html?player=' + opponent + '">' + comparisonOptions[opponent] + '</a>')
      + '</th>' + extra + '</tr>';
  }

  function renderComparison() {
    const first = performance[13];
    const second = performance[opponent];
    const opponentLabel = comparisonOptions[opponent];
    const benchmark = references[reference];
    byId('page-subtitle').textContent = 'T. Lindqvist and ' + opponentLabel;
    chips(byId('comparison-players'), comparisonOptions, opponent);
    chips(byId('comparison-refs'), Object.fromEntries(Object.entries(references).map(([key, entry]) => [key, entry.label])), reference);
    byId('compare-columns').innerHTML = compareHeader('<th class="num" scope="col">' + benchmark.label + '</th>');
    byId('compare-metrics').innerHTML = metrics.map((metric, index) => '<tr><th scope="row">' + metric.name
      + '</th><td class="num">' + metricValue(first.totals[index], index) + '</td><td class="num">'
      + metricValue(second.totals[index], index) + '</td><td class="num">' + metricValue(benchmark.values[index], index) + '</td></tr>').join('');
    byId('compare-zones').innerHTML = '<h3 class="eyebrow">T. Lindqvist</h3>' + zoneTable('T. Lindqvist', first.zones)
      + '<h3 class="eyebrow">' + opponentLabel + '</h3>' + zoneTable(opponentLabel, second.zones)
      + '<p class="chart-note">Zones show relative activity, scaled to the busiest zone for each sample.</p>';
    byId('strength-columns').innerHTML = compareHeader('');
    byId('compare-strength').innerHTML = ['Progression', 'Retention', 'Creation', 'Work rate'].map((label, index) =>
      '<tr><th scope="row">' + label + '</th><td class="num">' + format.num(first.strengths[index])
      + '</td><td class="num">' + format.num(second.strengths[index]) + '</td></tr>').join('');
    byId('compare-distribution').innerHTML = [[first, 'T. Lindqvist'], [second, opponentLabel]].map(([sample, name]) => (
      '<div class="toolbar"><span>' + name + '</span><span>' + format.num(sample.progressive[0], { dp: 1 })
      + ' per 90 min · ' + format.num(sample.progressive[1]) + '</span></div>'
    )).join('');
    byId('comparison-window').textContent = format.dateRange('2026-10-27', '2026-11-24');
  }

  function backTo(url, label) {
    const back = byId('back');
    back.href = url;
    back.querySelector('span').textContent = label;
    back.hidden = false;
  }

  function compareAction(against) {
    const action = byId('compare-action');
    action.querySelector('a').href = 'players.html?view=compare&against=' + against;
    action.hidden = false;
  }

  bindChips('position-filters', (value) => { position = value; renderRoster(); });
  byId('player-search').addEventListener('input', renderRoster);
  byId('clear-filters').addEventListener('click', () => {
    position = 'all';
    byId('player-search').value = '';
    renderRoster();
    byId('player-search').focus();
  });
  bindChips('profile-refs', (value) => { reference = value; renderBenchmarks(); });
  bindChips('trend-filters', (value) => { trend = value; renderTrend(); });
  bindChips('comparison-players', (value) => {
    opponent = value;
    const url = new URL(location.href);
    url.searchParams.set('against', value);
    history.replaceState(null, '', url);
    renderComparison();
  });
  bindChips('comparison-refs', (value) => { reference = value; renderComparison(); });

  byId(view).hidden = false;
  if (view === 'profile') {
    backTo('players.html', 'Players');
    byId('page-title').textContent = player.fullName || player.name;
    byId('page-subtitle').textContent = format.join(format.shirt(player.shirt), player.position);
    if (performance[player.shirt]) compareAction(player.shirt === 13 ? '3' : player.shirt);
    renderProfile();
  } else if (view === 'compare') {
    backTo('players.html?player=13', 'Tomas Lindqvist');
    byId('page-title').textContent = 'Compare players';
    renderComparison();
  } else {
    byId('page-subtitle').textContent = 'Squad availability and readiness';
    compareAction('3');
    renderRoster();
  }
  document.title = byId('page-title').textContent + ' · Meridian';
})();
