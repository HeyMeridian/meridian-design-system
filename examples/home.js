(function () {
  'use strict';

  const format = MeridianFormat;
  const byId = (id) => document.getElementById(id);
  const data = MeridianCoachData;
  const priorityIds = ['p13', 'p7', 'p21'];
  const reviewUrl = 'pitch.html?session=f03&amp;view=review&amp;flag=';
  const reviewLabels = { confirm: 'Confirm event', dismiss: 'Dismiss flag' };
  const squad = [
    [1, 'E. Morrow', 'Full', 'full'], [4, 'R. Calder', 'Full', 'full'],
    [7, 'N. Varga', 'Modified', 'mod'], [10, 'D. Ferrin', 'Full', 'full'],
    [13, 'T. Lindqvist', 'Full', 'full'], [21, 'J. Akande', 'Out', 'out']
  ];
  const loads = [420, 610, 540, 300, 0, 720, 480, 950, 330, 580, 690, 510, 290, 620];
  const references = ['Personal', 'Position', 'Match', 'Target'];
  const metrics = [
    ['Distance per minute', 'm/min', 104, 130, [96, 92, 118, 100], 'c-indigo'],
    ['High-speed distance', 'm', 412, 700, [380, 350, 640, 450], 'c-orange'],
    ['Sprints', '', 9, 16, [8, 7, 13, 10], 'c-purple'],
    ['Accelerations and decelerations', '', 58, 80, [52, 49, 61, 55], 'c-blue']
  ];
  const pitchLayers = ['Occupancy', 'High-speed', 'Acceleration / deceleration'];
  let day = 2;
  let drill = 4;
  let layer = 0;
  let benchmark = 1;
  let selectedLoad = loads.length - 1;
  let temporaryReviews;

  function button(label, index, selected, style = 'fchip') {
    return '<button class="' + style + (selected ? ' active' : '') + '" type="button" data-index="' + index
      + '" aria-pressed="' + selected + '">' + label + '</button>';
  }

  function badge(text, tone) {
    return '<span class="badge ' + tone + '">' + text + '</span>';
  }

  function bindSelector(id, update, render) {
    const mount = byId(id);
    mount.addEventListener('click', (event) => {
      const control = event.target.closest('[data-index]');
      if (!control || control.getAttribute('aria-pressed') === 'true') return;
      update(Number(control.dataset.index));
      render();
      mount.querySelector('[aria-pressed="true"]').focus();
    });
  }

  function renderWeek() {
    const saved = data.readSaved(data.planKey);
    byId('week-days').innerHTML = data.weeklyDates.map((date, index) =>
      button(format.date(date, 'short'), index, index === day, 'tab')).join('');
    const items = Object.entries(data.plan).filter(([, item]) => item.day === day);
    const total = items.reduce((sum, [, session]) => sum + session.load, 0);
    byId('day-load').textContent = 'Planned load ' + format.unit(total, 'AU');
    byId('day-sessions').innerHTML = items.map(([id, session]) => {
      const stage = data.stages[data.stageOf(id, saved)];
      return '<div class="toolbar"><a class="link" href="planning.html?session=' + id + '">'
        + format.join(session.time, session.name, session.venue) + '</a>' + badge(stage.label, stage.tone) + '</div>';
    }).join('') || '<div class="empty sm"><span class="empty-title">No sessions scheduled</span></div>';
  }

  function renderPriority() {
    const saved = temporaryReviews || data.readSaved(data.pitchKey);
    const flags = priorityIds.map((id) => data.flags.find((flag) => flag.id === id));
    const pending = flags.filter((flag) => !data.historyFor(saved, flag.id).length).length;
    byId('priority-count').textContent = format.num(pending) + ' pending';
    byId('priority').innerHTML = flags.map((flag) => {
      const history = data.historyFor(saved, flag.id);
      const latest = history.at(-1);
      const details = history.findLast((entry) => entry.choice === 'correct') || flag;
      const label = format.shirt(flag.shirt) + ' ' + flag.name;
      const status = latest ? badge(data.verdicts[latest.choice].label, data.verdicts[latest.choice].tone) : badge('Needs review', 'review');
      return '<div class="review-row coach-review-row"><div class="rr-body toolbar"><div><div class="rr-title">'
        + label + ' ' + status + '</div><div class="rr-meta">' + format.join(data.categories[details.category],
          format.clock(details.time), format.unit(flag.peak, flag.unit, { dp: 1 })) + '</div></div><div class="cluster">'
        + (latest ? '' : Object.entries(reviewLabels).map(([choice, text]) => '<button class="btn sm" data-verdict="' + choice
          + '" data-flag="' + flag.id + '" type="button" aria-label="' + text + ', ' + label + '">' + text + '</button>').join(''))
        + '<a class="link" data-open-event="' + flag.id + '" href="' + reviewUrl + flag.id + '" aria-label="Review ' + label
        + '">Open review</a></div></div></div>';
    }).join('');
  }

  function renderBenchmarks() {
    byId('reference-filters').innerHTML = references.map((name, index) => button(name, index, index === benchmark)).join('');
    byId('benchmarks').innerHTML = metrics.map(([name, unit, actual, max, values]) => {
      const ref = values[benchmark];
      return '<div class="bench-row"><span class="b-label">' + name + '</span><span class="b-val">'
        + format.unit(actual, unit) + ' <span class="delta' + (actual < ref ? ' down' : '') + '">'
        + format.delta((actual - ref) / ref * 100, '%') + '</span></span><div class="b-bar" data-tip="'
        + references[benchmark] + ' · ' + format.unit(ref, unit) + '"><div class="b-fill" style="width:'
        + actual / max * 100 + '%"></div><div class="b-mark" style="left:' + ref / max * 100 + '%"></div></div></div>';
    }).join('');
  }

  function renderTargets() {
    byId('targets').innerHTML = metrics.map(([name, unit, actual, max, values, colour]) => {
      const target = values[3];
      return '<div class="progress-row"><span class="p-label">' + name + '</span><span class="p-val'
        + (actual >= target ? ' over' : '') + '">' + format.unit(actual, unit) + ' / ' + format.num(target)
        + '</span><div class="progress"><span class="p-fill ' + colour + '" style="width:' + actual / max * 100
        + '%"></span><span class="p-target" style="left:' + target / max * 100 + '%"></span></div></div>';
    }).join('');
  }

  function renderDrill() {
    const current = data.drills[drill];
    byId('drill-filters').innerHTML = data.drills.map(({ name }, index) => button(name, index, index === drill)).join('');
    byId('pitch-filters').innerHTML = pitchLayers.map((name, index) => button(name, index, index === layer)).join('');
    byId('drill-bands').textContent = format.join(current.name, format.minutes(current.minutes), format.unit(current.intensity, 'm/min'));
    byId('open-drill').href = 'pitch.html?session=f03&drill=' + drill;
    const lanes = ['Left', 'Centre', 'Right'];
    const thirds = ['Defensive third', 'Middle third', 'Attacking third'];
    const weights = data.pitchZoneScores(current, ['occupancy', 'speed', 'acceleration'][layer]);
    byId('zone-table').innerHTML = '<table class="heatmap" aria-label="' + pitchLayers[layer]
      + ' index from 0 to 100"><thead><tr><th scope="col">Lane</th>' + thirds.map((third) =>
        '<th scope="col">' + third + '</th>').join('') + '</tr></thead><tbody>' + lanes.map((name, index) =>
        '<tr><th class="h-row" scope="row">' + name + '</th>' + weights[index].map((scaled) => {
          return '<td class="cell h' + Math.min(8, 1 + Math.floor(scaled / 13)) + '">' + format.num(scaled) + '</td>';
        }).join('') + '</tr>').join('') + '</tbody></table>';
  }

  function loadDate(index) {
    return '2026-11-' + (12 + index);
  }

  function renderLoads() {
    byId('selected-load').textContent = format.join(format.date(loadDate(selectedLoad), 'short'), format.unit(loads[selectedLoad], 'AU'));
    byId('load-history').innerHTML = loads.map((load, index) => {
      const label = format.join(format.date(loadDate(index), 'short'), format.unit(load, 'AU'));
      const active = index === selectedLoad;
      return '<button class="bar' + (active ? ' active' : '') + '" type="button" data-index="' + index
        + '" aria-label="' + label + '" aria-pressed="' + active + '" data-tip="' + label + '"><span class="bar-val">'
        + format.num(load) + '</span><span class="bar-col" style="height:' + load / 950 * 108 + 'px"></span><span class="bar-lbl"><b>'
        + format.num(12 + index) + '</b></span></button>';
    }).join('');
  }

  byId('priority').addEventListener('click', (event) => {
    const control = event.target.closest('[data-verdict]');
    if (!control) return;
    const { flag, verdict: choice } = control.dataset;
    const saved = temporaryReviews || data.readSaved(data.pitchKey);
    if (data.historyFor(saved, flag).length) {
      renderPriority();
      byId('priority').querySelector('[data-open-event="' + flag + '"]').focus();
      return;
    }
    const updated = { ...saved, [flag]: [{ choice, savedAt: new Date().toISOString() }] };
    try {
      localStorage.setItem(data.pitchKey, JSON.stringify(updated));
      temporaryReviews = undefined;
    } catch (error) {
      temporaryReviews = updated;
    }
    renderPriority();
    byId('priority').querySelector('[data-open-event="' + flag + '"]').focus();
    MeridianToast.show(temporaryReviews ? 'Verdict retained for this visit only' : 'Verdict saved',
      { type: temporaryReviews ? 'info' : 'success' });
  });

  function refreshSharedState() {
    renderWeek();
    renderPriority();
  }

  bindSelector('week-days', (value) => { day = value; }, renderWeek);
  bindSelector('drill-filters', (value) => { drill = value; }, renderDrill);
  bindSelector('pitch-filters', (value) => { layer = value; }, renderDrill);
  bindSelector('reference-filters', (value) => { benchmark = value; }, renderBenchmarks);
  bindSelector('load-history', (value) => { selectedLoad = value; }, renderLoads);
  window.addEventListener('pageshow', (event) => { if (event.persisted) refreshSharedState(); });
  window.addEventListener('storage', (event) => {
    if (event.key === data.planKey || event.key === data.pitchKey || event.key === null) refreshSharedState();
  });

  byId('home-date').textContent = format.date(data.weeklyDates[day], 'long');
  byId('squad-status').innerHTML = squad.map(([shirt, name, label, tone]) => '<div class="toolbar"><a class="link" href="players.html?player='
    + shirt + '">' + format.shirt(shirt) + ' ' + name + '</a>' + badge(label, tone) + '</div>').join('');
  refreshSharedState();
  renderBenchmarks();
  renderDrill();
  renderTargets();
  renderLoads();
})();
