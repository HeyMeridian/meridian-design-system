(function () {
  'use strict';

  const format = MeridianFormat;
  const byId = (id) => document.getElementById(id);
  const views = { attack: 'Attack', defence: 'Defence', shape: 'Shape', gk: 'Goalkeeper', set: 'Set pieces', opponent: 'Next opponent' };
  const attackNodes = { 1: [6, 34], 3: [30, 9], 4: [24, 25], 5: [24, 43], 2: [30, 59], 6: [44, 38],
    8: [50, 21], 10: [60, 40], 11: [80, 11], 9: [84, 34], 7: [80, 57] };
  const passes = [[1, 4, 9], [1, 5, 7], [4, 5, 11], [4, 3, 10], [5, 2, 9], [4, 6, 16], [5, 6, 14], [3, 8, 13],
    [2, 6, 8], [6, 8, 18], [6, 10, 15], [8, 10, 12], [8, 11, 9], [10, 9, 11], [10, 7, 7], [2, 7, 10], [9, 11, 5], [9, 7, 4]];
  const shots = [
    [9, 88, 30, 0.12], [23, 92, 36, 0.38, true], [31, 84, 40, 0.06], [38, 90, 26, 0.09],
    [52, 97, 38, 0.21], [61, 95, 33, 0.52, true], [66, 78, 34, 0.03], [70, 93, 42, 0.07],
    [74, 89, 34, 0.18], [81, 86, 22, 0.04], [85, 96, 30, 0.14], [88, 91, 44, 0.16]
  ];
  const opposingShots = [[12, 0.08], [27, 0.22], [33, 0.05], [44, 0.31], [58, 0.04], [69, 0.11], [77, 0.03], [86, 0.05]];
  const tackles = [[30, 40, 1], [36, 52, 1], [44, 30, 1], [48, 36, 1], [55, 48, 1], [58, 52, 1],
    [52, 58, 1], [62, 20, 1], [70, 14, 1], [72, 22, 1], [20, 44, 1], [64, 54, 1], [40, 24, 0],
    [46, 20, 0], [24, 50, 0], [74, 12, 0], [76, 46, 0], [60, 12, 0], [34, 30, 0]];
  const recoveries = [[4, 5, 2], [6, 7, 4], [3, 5, 2]];
  const ppda = [10, 7, 9.5, 6.5, 7, 9.5];
  const shapes = {
    in: { name: '3-2-5', width: 58, length: 52, area: 1512, nodes: { 1: [8, 34], 4: [30, 34], 5: [36, 18],
      2: [36, 50], 6: [48, 28], 3: [48, 42], 8: [56, 24], 11: [78, 6], 9: [80, 26], 7: [86, 40], 10: [80, 52] },
      hull: [[36, 18], [78, 6], [86, 40], [80, 52], [36, 50], [30, 34]] },
    out: { name: '4-4-2', width: 50, length: 34, area: 1086, nodes: { 1: [6, 34], 3: [26, 12], 5: [24, 26],
      4: [24, 42], 2: [26, 56], 7: [40, 10], 10: [38, 26], 6: [38, 42], 8: [40, 58], 11: [56, 24], 9: [56, 44] },
      hull: [[26, 12], [40, 10], [56, 24], [56, 44], [40, 58], [26, 56], [24, 42], [24, 26]] }
  };
  const goalmouth = [[-2.9, 1.7], [-2.9, 0.4], [-1.8, 0.5], [-0.3, 0.8], [0.1, 2.0],
    [0.8, 1.9], [1.8, 0.7], [2.7, 2.0, true], [2.9, 0.6, true]];
  const routines = {
    C2: { name: 'Near-post flick', runs: [[86, 46, 95, 40], [84, 38, 93, 35], [85, 30, 97, 32], [88, 24, 92, 28]],
      ball: [[104, 67], [102, 52], [95, 40]] },
    C5: { name: 'Far-post overload', runs: [[82, 30, 97, 22], [84, 22, 99, 26], [80, 40, 92, 34], [86, 48, 90, 44]],
      ball: [[104, 67], [106, 40], [98, 24]] },
    S1: { name: 'Short corner', runs: [[98, 60, 96, 52], [88, 44, 95, 38], [90, 34, 97, 30], [84, 30, 90, 36]],
      ball: [[104, 67], [98, 60], [95, 38]] }
  };
  const theirShape = [[58, 12], [58, 27], [58, 41], [58, 56], [76, 16], [76, 29], [76, 39], [76, 52], [48, 26], [48, 42]];
  const headings = ['Defensive third', 'Middle third', 'Attacking third'];
  const teamShots = shots.map(([minute, , , xg]) => [minute, xg]);
  const params = new URLSearchParams(location.search);
  const specialist = params.get('view') === 'specialist';
  const allowedViews = specialist ? ['gk', 'set', 'opponent'] : ['attack', 'defence', 'shape'];
  let activeView = allowedViews.includes(params.get('tab')) ? params.get('tab') : allowedViews[0];
  let phase = 'in';
  let routine = 'C2';

  function sumXg(events, lastMinute = 90) {
    return events.reduce((total, [minute, value]) => total + (minute <= lastMinute ? value : 0), 0);
  }

  function metric(label, value) {
    return '<div class="card stack tight"><span class="eyebrow">' + label + '</span><strong class="title num">' + value + '</strong></div>';
  }

  function filter(group, options, current) {
    return '<div class="fchips" role="group" aria-label="' + group + '">' + Object.entries(options).map(([value, label]) =>
      '<button class="fchip' + (value === current ? ' active' : '') + '" type="button" data-filter="' + value
      + '" aria-pressed="' + (value === current) + '">' + label + '</button>').join('') + '</div>';
  }

  function card(title, content, span = 6) {
    return '<section class="card span-' + span + ' stack match-matrix"><h2 class="title">' + title + '</h2>' + content + '</section>';
  }

  function table(headers, rows) {
    return '<div class="table-wrap"><table class="dtable"><thead><tr>' + headers.map((label) =>
      '<th scope="col">' + label + '</th>').join('') + '</tr></thead><tbody>' + rows.map(([first, ...rest]) =>
      '<tr><th scope="row">' + first + '</th>' + rest.map((value) => '<td>' + value + '</td>').join('') + '</tr>'
    ).join('') + '</tbody></table></div>';
  }

  function matrix(values, columns = headings) {
    const max = Math.max(...values.flat());
    return '<table class="heatmap"><thead><tr><th scope="col">Lane</th>' + columns.map((label) =>
      '<th scope="col">' + label + '</th>').join('') + '</tr></thead><tbody>' + values.map((row, i) =>
      '<tr><th scope="row" class="h-row">' + ['Left', 'Centre', 'Right'][i] + '</th>' + row.map((value) =>
        '<td class="cell h' + Math.min(8, 1 + Math.floor(value / max * 7)) + '">' + format.num(value) + '</td>').join('')
      + '</tr>').join('') + '</tbody></table>';
  }

  function canvas(id, label) {
    return '<canvas class="match-board" id="' + id + '" width="720" height="420" role="img" aria-label="' + label
      + '">' + label + '</canvas>';
  }

  function diagram(id, xStart = 0, xEnd = 105, yEnd = 68) {
    const element = byId(id);
    const context = element.getContext('2d');
    const css = getComputedStyle(element);
    const token = (name) => css.getPropertyValue('--' + name).trim();
    const pad = 26;
    const scaleX = (element.width - pad * 2) / (xEnd - xStart);
    const scaleY = (element.height - pad * 2) / yEnd;
    const x = (value) => pad + (value - xStart) * scaleX;
    const y = (value) => pad + value * scaleY;

    function line(points, colour, width = 2, dash = []) {
      context.beginPath();
      context.setLineDash(dash);
      context.strokeStyle = token(colour);
      context.lineWidth = width;
      points.forEach(([a, b], index) => { if (index) context.lineTo(x(a), y(b)); else context.moveTo(x(a), y(b)); });
      context.stroke();
      context.setLineDash([]);
    }

    function dot(a, b, colour, radius = 6, text = '') {
      context.beginPath();
      context.arc(x(a), y(b), radius, 0, Math.PI * 2);
      context.fillStyle = token(colour);
      context.fill();
      if (text) {
        context.font = '600 14px system-ui';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = token('bg-page');
        context.fillText(text, x(a), y(b));
      }
    }

    function arrow(start, end, colour) {
      line([start, end], colour, 3);
      const angle = Math.atan2(end[1] - start[1], end[0] - start[0]);
      const tail = (offset) => [end[0] - 2.5 * Math.cos(angle + offset), end[1] - 2.5 * Math.sin(angle + offset)];
      line([tail(0.5), end, tail(-0.5)], colour, 3);
    }

    function field() {
      const rect = (left, top, right, bottom) => line([[left, top], [right, top], [right, bottom],
        [left, bottom], [left, top]], 'text-soft');
      rect(xStart, 0, xEnd, yEnd);
      if (xStart === 0 && xEnd === 105) {
        line([[52.5, 0], [52.5, yEnd]], 'text-soft');
        context.beginPath();
        context.ellipse(x(52.5), y(34), 9.15 * scaleX, 9.15 * scaleY, 0, 0, Math.PI * 2);
        context.strokeStyle = token('text-soft');
        context.stroke();
      }
      if (xStart === 0) rect(0, 14, 16.5, 54);
      if (xEnd === 105) rect(88.5, 14, 105, 54);
    }

    return { line, dot, arrow, field };
  }

  function drawNodes(board, nodes, colour = 'series-blue') {
    Object.entries(nodes).forEach(([number, [x, y]]) => board.dot(x, y, colour, 12, number));
  }

  function formatMinutes(values) {
    return values.map((minute) => format.num(minute) + '′').join(', ');
  }

  function renderAttack() {
    const mainPairs = [...passes].sort((a, b) => b[2] - a[2]).slice(0, 5);
    byId('reports').innerHTML = card('Pass network', canvas('passes', 'Passes between average player positions. Thicker links show more completed passes.')
      + table(['From', 'To', 'Completed'], mainPairs.map(([a, b, n]) => [format.shirt(a), format.shirt(b), format.num(n)])))
      + card('Shot map', canvas('shots', 'Team shots in the attacking half. Larger dots show higher xG. Green marks indicate goals.')
        + table(['Minute', 'xG', 'Outcome'], shots.map(([minute, , , xg, goal]) => [
          format.num(minute) + '′', format.num(xg, { dp: 2 }), goal ? 'Goal' : 'No goal'
        ])))
      + card('Cumulative expected goals', canvas('xg', 'Expected goals accumulated over the match. Blue represents Meridian, orange the opponent.')
        + table(['Minute', 'Meridian', 'Opponent'], [0, 45, 90].map((minute) => [
          format.num(minute) + '′', format.num(sumXg(teamShots, minute), { dp: 2 }), format.num(sumXg(opposingShots, minute), { dp: 2 })
        ])), 12);
    const network = diagram('passes');
    network.field();
    passes.forEach(([from, to, number]) => network.line([attackNodes[from], attackNodes[to]], 'series-indigo', number / 4));
    drawNodes(network, attackNodes);
    const shotMap = diagram('shots', 52.5);
    shotMap.field();
    shots.forEach(([, x, y, xg, goal]) => shotMap.dot(x, y, goal ? 'status-plan' : 'series-orange', 4 + Math.sqrt(xg) * 14));
    const chart = diagram('xg', 0, 90, Math.ceil(sumXg(teamShots) * 2) / 2);
    const ymax = Math.ceil(sumXg(teamShots) * 2) / 2;
    chart.line([[0, ymax], [90, ymax]], 'text-soft');
    chart.line([[45, 0], [45, ymax]], 'text-soft', 2, [6, 6]);
    [[teamShots, 'series-blue'], [opposingShots, 'series-orange']].forEach(([events, colour]) => {
      let total = 0;
      const points = [[0, ymax]];
      events.forEach(([minute, amount]) => {
        points.push([minute, ymax - total], [minute, ymax - total - amount]);
        total += amount;
      });
      points.push([90, ymax - total]);
      chart.line(points, colour, 4);
    });
  }

  function renderDefence() {
    const pressures = Array.from({ length: 55 }, (_, i) => i % 3 === 0
      ? [70 + (i % 9) * 2.5, 46 + (i % 7) * 2.4] : [48 + (i * 37) % 50, 8 + (i * 53) % 56]);
    const won = tackles.filter(([, , success]) => success).length;
    byId('reports').innerHTML = card('Pressure map', canvas('pressures', '55 pressures, clustered mainly on the right in the opposing half.')
      + '<span class="muted">55 tagged pressures</span>')
      + card('Tackle locations', canvas('tackles', 'Green dots show successful tackles. Orange dots show unsuccessful tackles.')
        + '<span class="muted">' + format.num(won) + ' successful of ' + format.num(tackles.length) + ' attempts</span>')
      + card('Recoveries by zone', matrix(recoveries))
      + card('PPDA by 15-minute block', table(['Minute range', 'Passes per defensive action'], ppda.map((value, i) =>
        [format.num(i * 15) + '–' + format.num(i * 15 + 15) + '′', format.num(value, { dp: 1 })])));
    const pressureMap = diagram('pressures');
    pressureMap.field();
    pressures.forEach(([x, y]) => pressureMap.dot(x, y, 'series-blue', 4));
    const tackleMap = diagram('tackles');
    tackleMap.field();
    tackles.forEach(([x, y, success]) => tackleMap.dot(x, y, success ? 'status-plan' : 'series-orange'));
  }

  function renderShape() {
    const shape = shapes[phase];
    const label = phase === 'in' ? 'With ball' : 'Without ball';
    byId('reports').innerHTML = card('Team shape', filter('Possession phase', { in: 'With ball', out: 'Without ball' }, phase)
      + canvas('team-shape', label + ', formation ' + shape.name) + '<div class="cluster match-metrics" id="shape-metrics">'
      + metric('Formation', shape.name) + metric('Width', format.unit(shape.width, 'm'))
      + metric('Length', format.unit(shape.length, 'm')) + metric('Area', format.unit(shape.area, 'm²')) + '</div>', 8)
      + card('Formation timeline', table(['Minutes', 'Formation'], [
        ['0–24′', '4-3-3'], ['24–38′', '4-2-3-1'], ['38–46′', '4-3-3'], ['46–69′', '3-2-5'], ['69–90′', '4-2-3-1']
      ]), 4)
      + card('Line-breaking play', canvas('line-break', 'The sample shows plays from midfield into the opposing final third.'))
      + card('Match events', table(['Event', 'Minutes'], [
        ['Shots', formatMinutes(shots.map(([minute]) => minute))], ['Regains', formatMinutes([11, 30, 43, 56, 68, 83])],
        ['Sprints', formatMinutes([4, 16, 29, 51, 62, 71, 83])]
      ]));
    const board = diagram('team-shape');
    board.field();
    board.line([...shape.hull, shape.hull[0]], 'series-purple', 3);
    drawNodes(board, shape.nodes);
    const breaks = diagram('line-break');
    breaks.field();
    [[56, 14], [56, 28], [56, 40], [56, 54], [76, 12], [76, 26], [76, 42], [76, 56]].forEach(([x, y]) =>
      breaks.dot(x, y, 'series-orange'));
    [[44, 40, 62, 30], [62, 30, 86, 46], [48, 22, 70, 14]].forEach(([x, y, endX, endY]) =>
      breaks.arrow([x, y], [endX, endY], 'series-blue'));
  }

  function renderGoalkeeper() {
    byId('reports').innerHTML = card('Goal-mouth shot map', canvas('goal', 'Seven saves in green and two goals in orange, both to the goalkeeper’s right.')
      + '<a class="link" href="players.html?player=1">Open E. Morrow’s profile</a>')
      + card('Save direction', canvas('save-directions', 'Six example reaches from the set position to either side.'))
      + card('Starting positions', canvas('starting-positions', 'Starting positions for restarts and build-up on the defensive half.'))
      + card('Shot-stopping vs peers', table(['Goalkeeper', 'Post-shot xG minus goals allowed'], [
        ['GK A', '+2.3'], ['E. Morrow', '+1.4'], ['GK C', '+0.5'], ['GK D', '−0.7'], ['GK E', '−1.6']
      ]))
      + card('Distribution', canvas('distribution', 'Blue lines are short distributions, purple lines are long distributions.'))
      + card('Cross interventions', table(['Outcome', 'Count'], [['Claimed', '4'], ['Punched', '2'], ['Missed', '2']]))
      + card('Sweeper actions', canvas('sweeper', 'Five actions from the goal area into the defensive third.'), 12);
    const goal = diagram('goal', -4, 4, 2.8);
    goal.line([[-3.66, 2.8], [-3.66, 0.36], [3.66, 0.36], [3.66, 2.8]], 'text-soft', 3);
    goalmouth.forEach(([x, y, conceded]) => goal.dot(x, 2.8 - y, conceded ? 'series-orange' : 'status-plan', 9));
    const directions = diagram('save-directions', -4, 4, 3);
    [[-2.6, 2.5], [-2.1, 1.85], [-1.6, 1.1], [1.2, 0.95], [1.9, 1.6], [2.5, 2.25]].forEach(([x, y]) => {
      directions.line([[0, 2.35], [x, y]], 'series-blue', 3);
      directions.dot(x, y, 'series-blue');
    });
    const starts = diagram('starting-positions', 0, 52.5);
    starts.field();
    [[5, 31], [6, 35], [4, 33], [5.5, 37], [6.5, 33]].forEach(([x, y]) => starts.dot(x, y, 'series-orange'));
    [[9, 32], [10.5, 35], [8.5, 37], [11, 33], [9.5, 30]].forEach(([x, y]) => starts.dot(x, y, 'series-blue'));
    const distribution = diagram('distribution', 0, 52.5);
    distribution.field();
    [[18, 10], [20, 20], [18, 52], [16, 58]].forEach((end) => distribution.arrow([5, 34], end, 'series-blue'));
    [[34, 12], [46, 22], [50, 34], [44, 46], [38, 58]].forEach((end) => distribution.arrow([5, 34], end, 'series-purple'));
    const sweeper = diagram('sweeper', 0, 52.5);
    sweeper.field();
    [[22, 20], [26, 30], [21, 40], [27, 46], [24, 56]].forEach((end) => sweeper.arrow([5, 34], end, 'series-blue'));
  }

  function renderSetPieces() {
    const selected = routines[routine];
    byId('reports').innerHTML = card('Routine board · ' + routine + ' ' + selected.name, filter('Routine', { C2: 'C2 · near post', C5: 'C5 · far post', S1: 'S1 · short' }, routine)
      + canvas('routine-board', selected.name + ': four numbered runs in blue and the ball path dashed.'))
      + card('Corner deliveries', canvas('corners', 'Six deliveries from the right, mostly around the near post and penalty spot.'))
      + card('Free kicks', canvas('free-kicks', 'One direct attempt and two wide deliveries.'))
      + card('Routines that produce a shot', table(['Routine', 'Shots / attempts', 'Shot rate'], [
        ['Near-post corner', 6, 18], ['Far-post corner', 5, 20], ['Short corner', 2, 12], ['Wide free kick', 4, 16]
      ].map(([name, shots, attempts]) => [
        name, format.num(shots) + ' / ' + format.num(attempts), format.pct(shots / attempts * 100)
      ])));
    const board = diagram('routine-board', 52.5);
    board.field();
    selected.runs.forEach(([x, y, endX, endY], index) => {
      board.arrow([x, y], [endX, endY], 'series-blue');
      board.dot(x, y, 'series-blue', 12, format.num(index + 1));
    });
    board.line(selected.ball, 'text-strong', 3, [6, 6]);
    const corners = diagram('corners', 52.5);
    corners.field();
    [[94, 30], [92, 34], [96, 36], [90, 38], [93, 41], [97, 32]].forEach((end) => corners.arrow([104, 67], end, 'series-blue'));
    const kicks = diagram('free-kicks', 52.5);
    kicks.field();
    kicks.arrow([78, 31], [104, 32], 'series-orange');
    kicks.arrow([86, 12], [97, 30], 'series-purple');
    kicks.arrow([84, 58], [96, 38], 'series-purple');
  }

  function renderOpponent() {
    byId('reports').innerHTML = card('Attack channels', table(['Channel', 'Entries'], [
      ['Left', '44'], ['Centre', '21'], ['Right', '35']
    ]) + '<span class="muted">100 entries across four fixtures</span>')
      + card('Where they press', matrix([[4, 6, 9, 7], [2, 4, 5, 4], [2, 3, 4, 5]], ['Zone 1', 'Zone 2', 'Zone 3', 'Zone 4']))
      + card('Chances conceded', matrix([[1, 2, 6], [0, 3, 9], [1, 2, 4]]))
      + card('Tactical matchup', canvas('opponent-board', 'Meridian’s 4-3-3 in blue against the opponent’s 4-4-2 in orange.'));
    const board = diagram('opponent-board');
    board.field();
    drawNodes(board, attackNodes);
    theirShape.forEach(([x, y]) => board.dot(x, y, 'series-orange', 8));
  }

  const specialistMetrics = {
    gk: [['Saves', '7 / 9'], ['Post-shot xG − goals allowed', '+1.4'], ['Pass completion', '86%']],
    set: [['Routines leading to a shot', '17 / 66'], ['Goals', '3'], ['xG per 10 corners', '0.31']],
    opponent: [['Attack on the left', '44%'], ['Usual shape', '4-4-2'], ['Central shots allowed', '9']]
  };
  const renderers = { attack: renderAttack, defence: renderDefence, shape: renderShape, gk: renderGoalkeeper,
    set: renderSetPieces, opponent: renderOpponent };

  function render() {
    byId('view-filters').innerHTML = allowedViews.map((view) => (
      '<button class="tab' + (view === activeView ? ' active' : '') + '" type="button" data-view="' + view
      + '" aria-pressed="' + (view === activeView) + '">' + views[view] + '</button>'
    )).join('');
    const summary = specialist ? specialistMetrics[activeView] : [
      ['Result', 'Won 2–1'], ['xG · us / them', format.num(sumXg(teamShots), { dp: 2 }) + ' / ' + format.num(sumXg(opposingShots), { dp: 2 })],
      ['Possession', '56%'], ['Shots · us / them', format.num(shots.length) + ' / ' + format.num(opposingShots.length)], ['PPDA', '8.4']
    ];
    byId('summary').innerHTML = summary.map(([label, value]) => metric(label, value)).join('');
    byId('subtitle').textContent = specialist ? {
      gk: 'Goalkeeper · #01 E. Morrow', set: 'Set pieces · sample from 10 matches', opponent: 'Next opponent · Sat 28 Nov'
    }[activeView] : format.join(format.date('2026-11-21', 'short'), 'Away');
    renderers[activeView]();
  }

  byId('view-filters').addEventListener('click', (event) => {
    const control = event.target.closest('[data-view]');
    if (!control || activeView === control.dataset.view) return;
    activeView = control.dataset.view;
    const url = new URL(location.href);
    url.searchParams.set('tab', activeView);
    history.replaceState(null, '', url);
    render();
    byId('view-filters').querySelector('[aria-pressed="true"]').focus();
  });

  byId('reports').addEventListener('click', (event) => {
    const control = event.target.closest('[data-filter]');
    if (!control || control.getAttribute('aria-pressed') === 'true') return;
    if (activeView === 'shape') { phase = control.dataset.filter; renderShape(); }
    if (activeView === 'set') { routine = control.dataset.filter; renderSetPieces(); }
    byId('reports').querySelector('[data-filter][aria-pressed="true"]').focus();
  });

  const activeNav = byId(specialist ? 'specialist-nav' : 'match-nav');
  activeNav.classList.add('active');
  activeNav.setAttribute('aria-current', 'page');
  byId('title').textContent = specialist ? 'Specialist review' : 'Match analysis';
  byId('back').href = specialist ? 'match.html' : 'pitch.html?session=away';
  byId('back').querySelector('span').textContent = specialist ? 'Match analysis' : 'Pitch sessions';
  byId('related').href = specialist ? 'match.html' : 'match.html?view=specialist';
  byId('related').textContent = specialist ? 'Open match analysis' : 'Open specialist review';
  document.title = byId('title').textContent + ' · Meridian';
  render();
})();
