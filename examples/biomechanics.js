(function () {
  'use strict';

  const format = MeridianFormat;
  const byId = (id) => document.getElementById(id);
  const tests = [
    { name: 'CMJ landing', unit: 'N·s', baseline: 520 },
    { name: 'Single-leg hop', unit: 'cm', baseline: 162 },
    { name: '505 change of direction', unit: 's', baseline: 2.38, decimals: 2 },
    { name: 'Hip internal rotation', unit: '°', baseline: 38 },
    { name: 'Ankle dorsiflexion', unit: 'cm', baseline: 11.5, decimals: 1 },
    { name: 'Nordic force', unit: 'N', baseline: 410 }
  ];
  const players = [
    { shirt: 13, name: 'T. Lindqvist', fullName: 'Tomas Lindqvist', scores: [6, 16, 9, 4, 3, 11] },
    { shirt: 7, name: 'N. Varga', scores: [12, 8, 13, 6, 5, 17] },
    { shirt: 10, name: 'D. Ferrin', scores: [3, 5, 4, 7, 2, 6] },
    { shirt: 4, name: 'R. Calder', scores: [5, 4, 6, 12, 4, 8] },
    { shirt: 3, name: 'M. Sato', scores: [9, 11, 7, 5, 14, 9] },
    { shirt: 8, name: 'O. Brandt', scores: [4, 6, 5, 3, 6, 7] },
    { shirt: 11, name: 'K. Ilunga', scores: [7, 3, 8, 9, 3, 5] },
    { shirt: 9, name: 'L. Dufour', scores: [2, 7, 3, 4, 8, 6] },
    { shirt: 6, name: 'A. Reyes', scores: [8, 9, 5, 11, 4, 10] },
    { shirt: 21, name: 'J. Akande', scores: [18, 21, 15, 8, 9, 19] }
  ];
  const protocol = ['Countermovement jump', 'Single-leg hop', 'Drop jump 30 cm', '505 change of direction', 'Hip rotation range'];
  const trials = [{ height: 40.1, asymmetry: 9 }, { height: 41.2, asymmetry: 11 }, { height: 38.4, asymmetry: 14 }];
  const frames = [
    { name: 'Stand', time: 0.10, left: 4, right: 4, pose: [0, 0, 0] },
    { name: 'Unweight', time: 0.38, left: 52, right: 52, pose: [20, 32, 22] },
    { name: 'Bottom', time: 0.55, left: 96, right: 98, pose: [36, 62, 38] },
    { name: 'Take-off', time: 0.86, left: 10, right: 10, pose: [6, 4, 4] },
    { name: 'Landing', time: 1.28, left: 58, right: 66, pose: [28, 34, 30] }
  ];
  const forceSignal = [[0, 0.50], [0.2, 0.50], [0.38, 0.23], [0.6, 1.18], [0.72, 1.12],
    [0.86, 0], [1.22, 0], [1.28, 1.8], [1.34, 0.9], [1.4, 0.55]];
  const outcomes = {
    accept: { name: 'Accepted', tone: 'plan' },
    rerun: { name: 'Re-run requested', tone: 'partial' },
    exclude: { name: 'Excluded', tone: 'neutral' }
  };
  const profileTabs = { jump: 'Jump & force', sprint: 'Sprint & change of direction', mobility: 'Mobility' };
  const storageKey = 'meridian.assessment-example.v1';
  const params = new URLSearchParams(location.search);
  const view = ['profile', 'capture'].includes(params.get('view')) ? params.get('view') : 'lab';
  const player = players.find(({ shirt }) => shirt === Number(params.get('player'))) || players[0];
  let screening = { row: 0, column: 2 };
  let profileTab = Object.hasOwn(profileTabs, params.get('tab')) ? params.get('tab') : 'jump';
  let test = 0;
  let trial = 1;
  let frame = 4;
  let temporaryHistory;
  const form = byId('trial-form');

  function readHistory() {
    if (temporaryHistory) return temporaryHistory;
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || {};
    } catch (error) {
      return {};
    }
  }

  function trialHistory(history, index) {
    return Array.isArray(history[index]) ? history[index] : [];
  }

  function acceptedJump(history) {
    return trials.filter((_, index) => trialHistory(history, index).at(-1)?.choice === 'accept')
      .sort((a, b) => b.height - a.height)[0];
  }

  function stage(score) {
    if (score >= 15) return ['Review', 'review'];
    if (score >= 10) return ['Watch', 'partial'];
    return ['Within band', 'plan'];
  }

  function badge(name, tone) {
    return '<span class="badge ' + tone + '">' + name + '</span>';
  }

  function metric(name, value) {
    return '<div class="card stack tight"><span class="eyebrow">' + name + '</span><strong class="title num">' + value + '</strong></div>';
  }

  function button(label, value, selected, style = 'fchip') {
    return '<button class="' + style + (selected ? ' active' : '') + '" type="button" data-value="' + value
      + '" aria-pressed="' + selected + '">' + label + '</button>';
  }

  function table(columns, rows) {
    return '<div class="table-wrap"><table class="dtable"><thead><tr>' + columns.map((column) =>
      '<th scope="col">' + column + '</th>').join('') + '</tr></thead><tbody>' + rows.map(([name, ...values]) =>
      '<tr><th scope="row">' + name + '</th>' + values.map((value) => '<td>' + value + '</td>').join('') + '</tr>'
    ).join('') + '</tbody></table></div>';
  }

  function bindChoices(id, getSelection, change) {
    const controls = byId(id);
    controls.addEventListener('click', (event) => {
      const selected = event.target.closest('button[data-value]');
      if (!selected || selected.dataset.value === String(getSelection())) return;
      change(selected.dataset.value);
      controls.querySelector('button[aria-pressed="true"]')?.focus();
    });
  }

  function renderLab() {
    const accepted = acceptedJump(readHistory());
    byId('screening-count').textContent = format.num(players.reduce((count, entry) =>
      count + entry.scores.filter((value) => value >= 10).length, 0)) + ' outside sample band';
    byId('screening').innerHTML = table(['Player', ...tests.map(({ name }) => name)], players.map((entry, row) => [
      format.shirt(entry.shirt) + ' ' + entry.name,
      ...entry.scores.map((score, column) => '<button class="btn ghost sm" type="button" data-value="' + row + '-' + column
        + '" aria-label="' + entry.name + ', ' + tests[column].name + ', ' + format.pct(score) + ', ' + stage(score)[0]
        + '" aria-pressed="' + (screening.row === row && screening.column === column) + '">'
        + badge(format.pct(score), stage(score)[1]) + '</button>')
    ]));
    renderScreeningDetail();
    byId('distribution').innerHTML = table(['Test', 'Squad median', 'Highest', 'Watch / review'], tests.map(({ name }, index) => {
      const scores = players.map((entry) => entry.scores[index]).sort((a, b) => a - b);
      const middle = scores.length / 2;
      return [name, format.pct((scores[middle] + scores[middle - 1]) / 2, { dp: 1 }), format.pct(scores.at(-1)),
        format.num(scores.filter((value) => value >= 10).length)];
    }));
    const squadJumps = [[41.2, 0.52], [44.8, 0.61], [38.5, 0.47], [36.9, 0.43], [39.4, 0.49], [40.6, 0.50],
      [46.2, 0.64], [43.1, 0.58], [37.8, 0.45], [33.5, 0.38]];
    byId('squad-jumps').innerHTML = table(['Player', 'CMJ height', 'Reactive strength index'], squadJumps.map(([height, rsi], index) => [
      players[index].name, format.unit(index === 0 && accepted ? accepted.height : height, 'cm', { dp: 1 }),
      index === 0 && accepted ? format.MISSING : format.num(rsi, { dp: 2 })
    ]));
    byId('assessments').innerHTML = table(['Assessment', 'Date and location', 'Players', 'Status'], [
      ['<a class="link" href="biomechanics.html?view=capture">Screening · CMJ and hop</a>',
        'Wed 25 Nov · Lab 1', '8', accepted ? badge('Trial accepted', 'plan') : badge('In progress', 'partial')],
      ['Sprint mechanics', 'Mon 23 Nov · Pitch 2', '14', badge('Reviewed', 'plan')],
      ['Change of direction', 'Thu 19 Nov · Pitch 1', '16', badge('Reviewed', 'plan')],
      ['Mobility screen', 'Wed 18 Nov · Lab 1', '22', badge('Reviewed', 'plan')]
    ]);
  }

  function renderScreeningDetail() {
    const { row, column } = screening;
    const entry = players[row];
    const { name, unit, baseline, decimals } = tests[column];
    const score = entry.scores[column];
    const [label, tone] = stage(score);
    const comparison = baseline * (column === 2 ? 1 + score / 100 : 1 - score / 100);
    const values = (row + column) % 2 === 0 ? [baseline, comparison] : [comparison, baseline];
    byId('detail-title').textContent = name;
    byId('detail-status').innerHTML = badge(label, tone);
    byId('detail-player').textContent = format.shirt(entry.shirt) + ' ' + entry.name;
    byId('screening-detail').innerHTML = table(['Measure', 'Value'], [
      ['Asymmetry', format.pct(score)], ['Left', format.unit(values[0], unit, { dp: decimals || 0 })],
      ['Right', format.unit(values[1], unit, { dp: decimals || 0 })]
    ]);
    byId('profile-link').href = 'biomechanics.html?view=profile&player=' + entry.shirt;
  }

  function renderProfile() {
    const accepted = player.shirt === 13 ? acceptedJump(readHistory()) : undefined;
    const detailed = player.shirt === 13;
    byId('player-link').href = 'players.html?player=' + player.shirt;
    byId('profile-summary').innerHTML = metric('Screened tests', format.num(tests.length))
      + metric('Outside sample band', format.num(player.scores.filter((value) => value >= 10).length))
      + (detailed ? metric(accepted ? 'Accepted jump height' : 'Sample jump height',
        format.unit(accepted?.height ?? 41.2, 'cm', { dp: 1 })) : '');
    byId('basic-profile').hidden = detailed;
    byId('detailed-profile').hidden = !detailed;
    if (!detailed) {
      byId('profile-screening').innerHTML = table(['Measure', 'Asymmetry', 'Band'], tests.map(({ name }, index) =>
        [name, format.pct(player.scores[index]), badge(...stage(player.scores[index]))]));
      return;
    }
    renderProfileData();
  }

  function renderProfileData() {
    byId('profile-filters').innerHTML = Object.entries(profileTabs).map(([id, label]) =>
      button(label, id, id === profileTab, 'tab')).join('');
    const mount = byId('profile-data');
    if (profileTab === 'jump') {
      const accepted = acceptedJump(readHistory());
      const asymmetry = accepted?.asymmetry ?? 11;
      mount.innerHTML = '<h3 class="eyebrow">Countermovement jump · force–time</h3>'
        + '<canvas class="movement-canvas" id="profile-force-chart" width="960" height="240" role="img"></canvas>'
        + '<span class="chart-note">Left limb blue · right limb purple · landing marked with a dashed line</span>'
        + '<h3 class="eyebrow">Asymmetry by phase</h3>' + table(['Phase', 'Asymmetry', 'Side'], [
        ['Unweighting', 2, 'Left'], ['Braking', 6, 'Left'], ['Propulsion', 3, 'Right'], ['Landing', asymmetry, 'Left']
      ].map(([phase, score, side]) => [phase, format.pct(score), side]))
        + '<h3 class="eyebrow">Landing mechanics</h3>' + table(['Measure', 'Left', 'Right'], [
          ['Knee flexion at landing', '62°', '68°'], ['Peak landing force', '1.98 BW', '1.62 BW'], ['Time to stabilise', '0.41 s', '0.36 s']
        ])
        + '<h3 class="eyebrow">Jump height · eight weeks</h3>' + table(['Week', 'Height'],
          [39.8, 40.4, 39.1, 40.9, 41.5, 40.2, 40.8, accepted?.height ?? 41.2].map((height, index) => [
            'Week ' + format.num(index + 1), format.unit(height, 'cm', { dp: 1 })
          ]));
      chart('profile-force-chart', forceSignal.map(([t, force]) => [t, ...forceFor(force, t, asymmetry)]),
        2.2, 1.28, 'Sample force per limb in body weights; landing at 1.28 seconds');
      return;
    }
    if (profileTab === 'sprint') {
      const contact = [148, 141, 132, 128, 114, 123, 110, 120, 109, 119, 111, 121];
      mount.innerHTML = '<h3 class="eyebrow">Change of direction · 505</h3>' + table(['Side', 'Time', 'Knee valgus'], [
        ['Left', '2.36 s', '7°'], ['Right', '2.46 s', '11°']
      ]) + '<h3 class="eyebrow">Ground contact · step by step</h3>' + table(['Step', 'Foot', 'Contact time'],
        contact.map((time, index) => [format.num(index + 1), index % 2 ? 'Right' : 'Left', format.unit(time, 'ms')]))
        + '<h3 class="eyebrow">Stride length and frequency</h3>' + table(['Speed', 'Stride length', 'Frequency'],
          [[5, 1.62, 3.1], [6, 1.85, 3.25], [7, 2.02, 3.48], [8, 2.20, 3.65], [8.6, 2.26, 3.82], [9.2, 2.28, 4.05]]
            .map(([speed, stride, cadence]) => [format.unit(speed, 'm/s', { dp: 1 }),
              format.unit(stride, 'm', { dp: 2 }), format.unit(cadence, 'Hz', { dp: 2 })]))
        + '<h3 class="eyebrow">Max-velocity key frame</h3>' + table(['Measure', 'Angle'], [
          ['Hip extension at toe-off', '18°'], ['Front thigh angle', '62°'], ['Trunk lean', '14°'], ['Ankle at touchdown', '92°']
        ]);
      return;
    }
    mount.innerHTML = '<h3 class="eyebrow">Range of motion and joint measures</h3>'
      + table(['Measure', 'Left', 'Right', 'Asymmetry'], [
        ['Hip internal rotation', 38, 29, '°'], ['Hip external rotation', 46, 47, '°'],
        ['Hamstring straight-leg raise', 82, 80, '°'], ['Adductor', 44, 42, '°'],
        ['Ankle dorsiflexion', 12.1, 12.6, 'cm'], ['Knee flexion', 138, 136, '°']
      ].map(([name, left, right, unit]) => [name, format.unit(left, unit, { dp: unit === 'cm' ? 1 : 0 }),
        format.unit(right, unit, { dp: unit === 'cm' ? 1 : 0 }), format.pct(Math.abs(left - right) / Math.max(left, right) * 100)]));
  }

  function chart(id, points, max, time, description) {
    const element = byId(id);
    const context = element.getContext('2d');
    const css = getComputedStyle(element);
    const token = (name) => css.getPropertyValue('--' + name).trim();
    const margin = 20;
    const x = (value) => margin + value / 1.4 * (element.width - margin * 2);
    const y = (value) => element.height - margin - value / max * (element.height - margin * 2);
    context.clearRect(0, 0, element.width, element.height);
    const lines = [
      { colour: 'text-soft', points: [[0, 0], [1.4, 0]] },
      { colour: 'series-blue', points: points.map(([t, left]) => [t, left]) },
      { colour: 'series-purple', points: points.map(([t, , right]) => [t, right]) },
      { colour: 'text-strong', points: [[time, 0], [time, max]], dash: [6, 5] }
    ];
    lines.forEach((line) => {
      context.beginPath();
      context.strokeStyle = token(line.colour);
      context.lineWidth = 3;
      context.setLineDash(line.dash || []);
      line.points.forEach(([a, b], index) => { if (index) context.lineTo(x(a), y(b)); else context.moveTo(x(a), y(b)); });
      context.stroke();
    });
    context.setLineDash([]);
    element.setAttribute('aria-label', description);
  }

  function drawPose(selected) {
    const element = byId('pose');
    const context = element.getContext('2d');
    const css = getComputedStyle(element);
    const [trunk, thigh, shin] = selected.pose;
    const vector = ([x, y], length, degrees) => {
      const angle = degrees * Math.PI / 180;
      return [x + length * Math.sin(angle), y + length * Math.cos(angle)];
    };
    const ankle = [141, 212];
    const knee = vector(ankle, 55, 180 - shin);
    const hip = vector(knee, 57, 180 + thigh);
    const shoulder = vector(hip, 55, 180 - trunk);
    const head = vector(shoulder, 19, 180);
    context.clearRect(0, 0, element.width, element.height);
    context.strokeStyle = css.getPropertyValue('--series-blue').trim();
    context.lineWidth = 5;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(ankle[0] + 20, ankle[1]);
    [ankle, knee, hip, shoulder].forEach(([x, y]) => context.lineTo(x, y));
    context.stroke();
    context.beginPath();
    context.arc(head[0], head[1], 10, 0, Math.PI * 2);
    context.stroke();
    element.setAttribute('aria-label', 'Illustrated sagittal pose · ' + selected.name);
  }

  function forceFor(point, time, asymmetry) {
    const balance = time > 1.22 ? asymmetry / 100 : 0.03;
    return [point * (1 + balance), point * (1 - balance)];
  }

  function interpolateForce(time) {
    const index = forceSignal.findIndex(([t]) => t >= time);
    if (index <= 0) return forceSignal[0][1];
    const [startTime, start] = forceSignal[index - 1];
    const [stopTime, stop] = forceSignal[index];
    return start + (stop - start) * (time - startTime) / (stopTime - startTime);
  }

  function renderFrame() {
    const selected = frames[frame];
    const measured = trials[trial];
    const time = format.unit(selected.time, 's', { dp: 2 });
    byId('frames').innerHTML = frames.map((item, index) => button(item.name, index, frame === index)).join('');
    byId('frame-detail').innerHTML = table(['Frame', 'Time', 'Left knee', 'Right knee', 'Left force', 'Right force'], [
      [selected.name, time, format.unit(selected.left, '°'), format.unit(selected.right, '°'),
        ...forceFor(interpolateForce(selected.time), selected.time, measured.asymmetry).map((force) => format.unit(force, 'BW', { dp: 2 }))]
    ]);
    drawPose(selected);
    chart('knee-chart', [[0, 4, 4], ...frames.map(({ time, left, right }) => [time, left, right]), [1.4, 51, 59]],
      110, selected.time, 'Sample knee flexion in degrees at ' + selected.name + ', ' + time);
    chart('force-chart', forceSignal.map(([t, force]) => [t, ...forceFor(force, t, measured.asymmetry)]),
      2.2, selected.time, 'Sample force per limb in body weights at ' + selected.name + ', ' + time);
  }

  function renderAudit(history) {
    const latest = history.at(-1);
    byId('capture-status').innerHTML = latest ? badge(outcomes[latest.choice].name, outcomes[latest.choice].tone)
      : badge('Awaiting verdict', 'partial');
    const list = byId('capture-audit');
    list.replaceChildren();
    const add = (text) => {
      const item = document.createElement('li');
      item.textContent = text;
      list.append(item);
    };
    add('09:41 · Sample trial captured');
    if (trials[trial].asymmetry >= 10) add('09:41 · Landing asymmetry flagged');
    history.forEach((entry) => add(format.join(format.date(entry.savedAt, 'short'), format.time(entry.savedAt), outcomes[entry.choice].name)));
  }

  function renderCapture() {
    byId('protocol').innerHTML = protocol.map((name, index) => button(name, index, test === index, 'btn')).join('');
    byId('capture-test-title').textContent = protocol[test];
    byId('capture-empty').hidden = test === 0;
    byId('capture-review').hidden = test !== 0;
    if (test !== 0) {
      byId('capture-status').textContent = '';
      return;
    }
    const saved = readHistory();
    const history = trialHistory(saved, trial);
    const measured = trials[trial];
    byId('trials').innerHTML = trials.map((item, index) => {
      const status = trialHistory(saved, index).at(-1);
      return button(format.join('Trial ' + format.num(index + 1), format.unit(item.height, 'cm', { dp: 1 }),
        status ? outcomes[status.choice].name : null), index, trial === index);
    }).join('');
    byId('trial-summary').innerHTML = metric('Jump height', format.unit(measured.height, 'cm', { dp: 1 }))
      + metric('Landing asymmetry', format.pct(measured.asymmetry));
    renderFrame();
    form.reset();
    form.elements.choice.value = history.at(-1)?.choice || '';
    byId('save-trial').disabled = !form.elements.choice.value;
    renderAudit(history);
  }

  bindChoices('screening', () => screening.row + '-' + screening.column, (value) => {
    const [row, column] = value.split('-').map(Number);
    screening = { row, column };
    renderLab();
  });
  bindChoices('profile-filters', () => profileTab, (value) => {
    profileTab = value;
    renderProfileData();
  });
  bindChoices('protocol', () => test, (value) => { test = Number(value); renderCapture(); });
  bindChoices('trials', () => trial, (value) => { trial = Number(value); renderCapture(); });
  bindChoices('frames', () => frame, (value) => { frame = Number(value); renderFrame(); });
  form.addEventListener('change', () => { byId('save-trial').disabled = !form.elements.choice.value; });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const choice = form.elements.choice.value;
    if (test !== 0 || !Object.hasOwn(outcomes, choice)) return;
    const history = readHistory();
    const next = { ...history, [trial]: [...trialHistory(history, trial), { choice, savedAt: new Date().toISOString() }] };
    let persisted = true;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      temporaryHistory = undefined;
    } catch (error) {
      temporaryHistory = next;
      persisted = false;
    }
    renderCapture();
    byId('save-trial').focus();
    MeridianToast.show(persisted ? 'Trial verdict saved' : 'Verdict retained for this visit only', { type: persisted ? 'success' : 'info' });
  });

  document.title = ({ lab: 'Movement lab', profile: 'Movement profile', capture: 'Assessment capture' })[view] + ' · Meridian';
  byId('movement-title').textContent = view === 'profile' ? player.fullName || player.name : document.title.split(' · ')[0];
  byId('movement-subtitle').textContent = {
    lab: 'Screening, asymmetry and assessment review',
    profile: format.join(format.shirt(player.shirt), 'Movement profile'),
    capture: 'Tomas Lindqvist · Lab 1 · Recorded sample signals'
  }[view];
  byId('movement-back').hidden = view === 'lab';
  byId('movement-action').hidden = view === 'capture' || (view === 'profile' && player.shirt !== 13);
  byId(view).hidden = false;
  if (view === 'lab') renderLab();
  if (view === 'profile') renderProfile();
  if (view === 'capture') {
    byId('capture-checks').innerHTML = table(['Check', 'Sample reading'], [
      ['Plate–video sync', '±2 ms'], ['Calibration', '08:55'], ['Marker dropout', '2%'], ['Both feet on plates', 'Yes']
    ]);
    renderCapture();
  }
})();
