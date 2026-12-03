(function () {
  'use strict';

  const format = MeridianFormat;
  const byId = (id) => document.getElementById(id);
  const sessions = {
    recovery: { name: 'Recovery', date: '2026-11-23', attendance: [16, 18] },
    power: { name: 'Lower power', date: '2026-11-25', attendance: [18, 20] },
    upper: { name: 'Upper + core', date: '2026-11-26', attendance: [null, 20] },
    activation: { name: 'Activation', date: '2026-11-27', attendance: [null, 20] }
  };
  const exercises = ['Back squat', 'RDL', 'Nordic curl', 'Copenhagen', 'Box jump', 'Trap bar'];
  const players = [
    { shirt: 1, name: 'E. Morrow', programme: 'VVVOVV' },
    { shirt: 4, name: 'R. Calder', programme: 'VVOVVP' },
    { shirt: 7, name: 'N. Varga', programme: 'VOPVVV' },
    { shirt: 10, name: 'D. Ferrin', programme: 'VVVVOV' },
    { shirt: 13, name: 'T. Lindqvist', programme: 'VVRPVV' },
    { shirt: 8, name: 'O. Brandt', programme: 'OVVNVV' },
    { shirt: 11, name: 'K. Ilunga', programme: 'VVCVVO' },
    { shirt: 3, name: 'M. Sato', programme: 'VPVVRV' },
    { shirt: 6, name: 'A. Reyes', programme: 'VVVVVN' },
    { shirt: 9, name: 'L. Dufour', programme: 'OVVVPV' }
  ];
  const statuses = {
    V: { label: 'Verified', badge: 'plan', short: 'V', reps: [5, 5, 4, 4] },
    O: { label: 'Observed', badge: 'neutral', short: 'O', reps: [5, 5, 4, 4] },
    P: { label: 'Partial', badge: 'partial', short: 'P', reps: [5, 4, 2, 0] },
    N: { label: 'Not observed', badge: 'neutral', short: '—', reps: [] },
    R: { label: 'Needs review', badge: 'review', short: 'R', reps: [5, 5, 3, 4] },
    C: { label: 'Corrected', badge: 'plan', short: 'C', reps: [5, 5, 4, 3] },
    S: { label: 'Scheduled', badge: 'neutral', short: '—', reps: [] },
    D: { label: 'Dismissed', badge: 'neutral', short: 'D' }
  };
  const plannedReps = [5, 5, 4, 4];
  const repSamples = [
    { time: 4, range: 96 }, { time: 11, range: 92 },
    { time: 19, range: 88 }, { time: 27, range: 54, uncertain: true }
  ];
  const clip = '../assets/demo/player03_squat_set1_000.0s-028.3s_6reps.mp4';
  const thumbnail = '../assets/demo/placeholder_thumb.jpg';
  const correctiveWork = [
    { id: 'landing', shirt: 13, finding: 'Single-leg landing · 16% left', exercises: 'Single-leg drop landing, lateral step-down', dosage: '3 × 6 each' },
    { id: 'nordic', shirt: 7, finding: 'Nordic force · 17% right', exercises: 'Single-leg Nordic (left), hip thrust iso', dosage: '3 × 5' },
    { id: 'ankle', shirt: 3, finding: 'Ankle dorsiflexion · 14% right', exercises: 'Knee-to-wall mobility, tib raise', dosage: '2 × 12' },
    { id: 'hip', shirt: 13, finding: 'Hip internal rotation · 24% right', exercises: '90/90 hip switch, banded internal rotation', dosage: '2 × 10' }
  ];
  const sampleHistory = {
    '13-2': [['2026-10-21', 2], ['2026-10-28', 3], ['2026-11-04', 3], ['2026-11-11', 3], ['2026-11-18', 4]]
  };
  const verdictCodes = { confirm: 'V', correct: 'C', dismiss: 'D' };
  const storageKey = 'meridian.gym-example.v1';
  const defaults = { verdicts: {}, corrective: { 'power-landing': true, 'power-nordic': true } };

  let temporaryState;
  const query = new URLSearchParams(location.search);
  const requestedSession = query.get('session');
  let sessionId = Object.hasOwn(sessions, requestedSession) ? requestedSession : 'power';
  const requestedShirt = Number(query.get('player'));
  const requestedExercise = query.has('exercise') ? Number(query.get('exercise')) : 2;
  let selected = {
    shirt: players.some(({ shirt }) => shirt === requestedShirt) ? requestedShirt : 13,
    exercise: Number.isInteger(requestedExercise) && exercises[requestedExercise] ? requestedExercise : 2
  };
  let activeReview;
  let reviewOpener;
  let clipContent;
  let clipUrl;
  let state = loadState();

  const dialog = byId('rep-review');
  const form = byId('verdict-form');
  const correction = byId('rep-count');
  const sessionControls = byId('sessions');
  const programme = byId('programme');

  function loadState() {
    if (temporaryState) return temporaryState;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved) {
        return {
          verdicts: { ...saved.verdicts },
          corrective: { ...defaults.corrective, ...saved.corrective }
        };
      }
    } catch (error) {
      return defaults;
    }
    return defaults;
  }

  function saveState(change) {
    const next = change(loadState());
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      temporaryState = undefined;
      state = next;
      return true;
    } catch (error) {
      temporaryState = next;
      state = next;
      return false;
    }
  }

  function storedVerdict(shirt, exercise) {
    return state.verdicts[reviewKey(shirt, exercise)];
  }

  function reviewKey(shirt, exercise) {
    return sessionId + '-' + shirt + '-' + exercise;
  }

  function observation(player, exercise) {
    if (sessions[sessionId].attendance[0] === null) return 'S';
    const original = player.programme[exercise];
    if (sessionId === 'recovery' && original === 'R') return 'V';
    if (sessionId === 'recovery' && original === 'P') return 'C';
    return original;
  }

  function outcome(player, exercise) {
    const original = observation(player, exercise);
    if (original !== 'R') return original;
    const verdict = storedVerdict(player.shirt, exercise);
    return verdict ? verdictCodes[verdict.choice] : original;
  }

  function badge(code, short) {
    const status = statuses[code];
    return '<span class="badge ' + status.badge + '">' + (short ? status.short : status.label) + '</span>';
  }

  function empty(message) {
    return '<div class="empty sm"><span class="empty-title">' + message + '</span></div>';
  }

  function renderSessions() {
    sessionControls.innerHTML = Object.entries(sessions).map(([id, session]) => {
      const current = id === sessionId;
      return '<button class="tab' + (current ? ' active' : '') + '" type="button" data-session="' + id
        + '" aria-pressed="' + current + '">' + format.date(session.date, 'short') + ' · ' + session.name + '</button>';
    }).join('');
  }

  function renderOverview() {
    const session = sessions[sessionId];
    const queue = [];
    let observed = 0;
    let verified = 0;
    const rows = players.map((player) => {
      const cells = exercises.map((exercise, index) => {
        const original = observation(player, index);
        const code = outcome(player, index);
        const current = player.shirt === selected.shirt && index === selected.exercise;
        if (original !== 'N' && original !== 'S') observed++;
        if (code === 'V' || code === 'C') verified++;
        if (original === 'R') queue.push({ player, index, code });
        const label = player.name + ', ' + exercise + ', ' + statuses[code].label;
        return '<td><button type="button" class="btn sm ghost' + (current ? ' active' : '') + '" data-exercise="' + index
          + '" data-shirt="' + player.shirt + '" aria-label="' + label + '" data-tip="' + label
          + '" aria-pressed="' + current + '">' + badge(code, true) + '</button></td>';
      }).join('');
      return '<tr><th scope="row"><a class="link" href="players.html?player=' + player.shirt + '">'
        + format.shirt(player.shirt) + ' ' + player.name + '</a></th>' + cells + '</tr>';
    });
    programme.innerHTML = rows.join('');
    byId('attendance').textContent = session.attendance[0] === null ? 'Scheduled' : session.attendance.map(format.num).join(' / ');
    byId('observed').textContent = session.attendance[0] === null ? format.MISSING : format.num(observed);
    byId('verified').textContent = session.attendance[0] === null ? format.MISSING : format.num(verified);
    renderQueue(queue);
    renderExercise();
    renderCorrective();
  }

  function renderQueue(queue) {
    const outstanding = queue.filter((item) => item.code === 'R');
    const completed = queue.filter((item) => item.code !== 'R');
    byId('queue-count').textContent = format.num(outstanding.length) + ' pending';
    byId('queue').innerHTML = [...outstanding, ...completed].map(({ player, index, code }) => (
      '<div class="review-row">'
        + '<div class="rr-thumb"><img src="' + thumbnail + '" alt=""><span class="dur">' + format.clock(28) + '</span></div>'
        + '<div class="rr-body toolbar"><div><div class="rr-title">' + exercises[index] + ' · Set 3 ' + badge(code)
        + '</div><div class="rr-meta">' + format.shirt(player.shirt) + ' ' + player.name + '</div></div>'
        + reviewButton(player.shirt, index, code === 'R' ? 'Review clip' : 'Open verdict', 'queue') + '</div></div>'
    )).join('') || empty('No sets need review for this session');
  }

  function renderExercise() {
    const player = players.find((item) => item.shirt === selected.shirt);
    const index = selected.exercise;
    const original = observation(player, index);
    const code = outcome(player, index);
    const verdict = original === 'R' ? storedVerdict(player.shirt, index) : undefined;
    byId('exercise-heading').textContent = exercises[index];
    byId('exercise-player').textContent = format.shirt(player.shirt) + ' ' + player.name;
    const status = byId('exercise-status');
    status.className = 'badge ' + statuses[code].badge;
    status.textContent = statuses[code].label;
    const display = plannedReps.map((target, set) => {
      const observed = statuses[original].reps[set];
      const counts = format.num(observed) + ' observed / ' + format.num(target) + ' planned';
      const recorded = set === 2 && verdict
        ? ' · ' + (verdict.choice === 'dismiss' ? 'Dismissed' : format.num(verdict.reps) + ' recorded')
        : '';
      return '<div class="toolbar"><strong>Set ' + format.num(set + 1) + '</strong><span class="muted">' + counts + recorded + '</span></div>';
    }).join('');
    const action = original === 'R' ? reviewButton(player.shirt, index, 'Review set 3', 'exercise') : '';
    byId('exercise-sets').innerHTML = display + action;
  }

  function reviewButton(shirt, index, label, source) {
    return '<button class="btn sm" type="button" data-review="' + shirt + '-' + index + '" data-source="' + source
      + '"><i class="ph ph-play" aria-hidden="true"></i>' + label + '</button>';
  }

  function renderCorrective() {
    let count = 0;
    byId('corrective').innerHTML = correctiveWork.map((item) => {
      const added = Boolean(state.corrective[sessionId + '-' + item.id]);
      if (added) count++;
      const player = players.find(({ shirt }) => shirt === item.shirt);
      const buttonLabel = added ? 'Remove from session' : 'Add to session';
      return '<tr><th scope="row">' + format.shirt(player.shirt) + ' ' + player.name + '</th><td>' + item.finding
        + '</td><td>' + item.exercises + '</td><td>' + item.dosage + '</td><td><button type="button" class="btn sm'
        + (added ? ' active' : '') + '" data-corrective="' + item.id + '" aria-label="' + buttonLabel + ', '
        + player.name + ', ' + item.exercises + '">' + buttonLabel + '</button></td></tr>';
    }).join('');
    byId('corrective-count').textContent = format.num(count) + ' added to ' + sessions[sessionId].name;
  }

  function renderHistory() {
    const { shirt, exercise } = activeReview;
    const entries = sampleHistory[shirt + '-' + exercise] || [];
    const result = storedVerdict(shirt, exercise);
    const prior = entries.map(([date, reps]) => '<tr><th scope="row">' + format.date(date, 'short')
      + '</th><td>' + format.num(reps) + '</td></tr>').join('');
    let current = 'Awaiting verdict';
    if (result) current = result.choice === 'dismiss' ? 'Dismissed · no reps recorded' : format.num(result.reps);
    byId('player-history').innerHTML = prior + '<tr><th scope="row">' + format.date(sessions[sessionId].date, 'short')
      + '</th><td>' + current + '</td></tr>';
  }

  function showRep(index) {
    const rep = repSamples[index];
    const detail = byId('rep-detail');
    const label = format.join('Rep ' + format.num(index + 1), format.clock(rep.time),
      'Range of motion ' + format.pct(rep.range), rep.uncertain ? 'Low confidence' : null);
    if (detail.textContent !== label) detail.textContent = label;
  }

  function loadClip(video) {
    if (location.protocol === 'file:') {
      video.src = clip;
      return;
    }
    // A local preview server may only serve the entire file. A Blob provides
    // random access to the demo clip for the player's rep markers.
    clipContent ||= fetch(clip).then((response) => {
      if (!response.ok) throw new Error('Demo clip unavailable');
      return response.blob();
    }).catch((error) => {
      clipContent = undefined;
      throw error;
    });
    clipContent.then((content) => {
      if (!video.isConnected) return;
      clipUrl = URL.createObjectURL(content);
      video.src = clipUrl;
    }).catch(() => {
      if (video.isConnected) byId('clip-error').hidden = false;
    });
  }

  function renderClip() {
    const mount = byId('review-clip');
    byId('clip-error').hidden = true;
    const player = document.createElement('div');
    player.className = 'clip-player';
    player.setAttribute('data-clip-player', '');
    player.dataset.moments = repSamples.map((rep, index) => rep.time + ':Rep ' + format.num(index + 1)).join(',');
    const stage = document.createElement('div');
    stage.className = 'cp-stage';
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.playsInline = true;
    video.poster = thumbnail;
    video.addEventListener('error', () => { byId('clip-error').hidden = false; });
    stage.append(video);
    player.append(stage);
    mount.replaceChildren(player);
    MeridianClipPlayer.init(player);
    player.addEventListener('moment', (event) => {
      showRep(repSamples.findIndex((rep) => rep.time === event.detail.time));
    });
    video.addEventListener('timeupdate', () => {
      let current = 0;
      repSamples.forEach((rep, index) => { if (video.currentTime >= rep.time - 0.05) current = index; });
      showRep(current);
    });
    video.addEventListener('loadedmetadata', () => {
      video.currentTime = repSamples[repSamples.length - 1].time;
    }, { once: true });
    loadClip(video);
    showRep(repSamples.length - 1);
  }

  function updateVerdictForm() {
    const choice = form.elements.verdict.value;
    byId('correction').hidden = choice !== 'correct';
    correction.disabled = choice !== 'correct';
    byId('save-verdict').disabled = !choice;
  }

  function openReview(button) {
    const [shirt, exercise] = button.dataset.review.split('-').map(Number);
    const player = players.find((item) => item.shirt === shirt);
    const existing = storedVerdict(shirt, exercise);
    activeReview = { shirt, exercise };
    reviewOpener = { key: button.dataset.review, source: button.dataset.source };
    byId('review-title').textContent = exercises[exercise] + ' · Set 3';
    byId('review-context').textContent = format.join(format.shirt(shirt) + ' ' + player.name, sessions[sessionId].name);
    const status = byId('review-status');
    const code = outcome(player, exercise);
    status.className = 'badge ' + statuses[code].badge;
    status.textContent = statuses[code].label;
    const observed = statuses.R.reps[2];
    byId('confirm-label').textContent = 'Confirm ' + format.num(observed) + ' observed reps';
    form.reset();
    form.elements.verdict.value = existing?.choice || '';
    correction.value = existing?.choice === 'correct' ? existing.reps : plannedReps[2];
    updateVerdictForm();
    renderHistory();
    renderClip();
    MeridianDialog.open(dialog);
  }

  sessionControls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-session]');
    if (!button || sessionId === button.dataset.session) return;
    sessionId = button.dataset.session;
    renderSessions();
    renderOverview();
    sessionControls.querySelector('[aria-pressed="true"]').focus();
  });

  programme.addEventListener('click', (event) => {
    const button = event.target.closest('[data-exercise]');
    if (!button) return;
    const previous = programme.querySelector('[aria-pressed="true"]');
    previous.classList.remove('active');
    previous.setAttribute('aria-pressed', 'false');
    button.classList.add('active');
    button.setAttribute('aria-pressed', 'true');
    selected = { shirt: Number(button.dataset.shirt), exercise: Number(button.dataset.exercise) };
    renderExercise();
  });

  byId('corrective').addEventListener('click', (event) => {
    const button = event.target.closest('[data-corrective]');
    if (!button) return;
    const id = button.dataset.corrective;
    const key = sessionId + '-' + id;
    const saved = saveState((current) => ({
      ...current,
      corrective: { ...current.corrective, [key]: !current.corrective[key] }
    }));
    renderCorrective();
    byId('corrective').querySelector('[data-corrective="' + id + '"]').focus();
    if (!saved) MeridianToast.show('Change retained for this visit only', { type: 'info' });
  });

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-review]');
    if (button) openReview(button);
  });

  form.addEventListener('change', updateVerdictForm);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const choice = form.elements.verdict.value;
    if (!choice || !activeReview) return;
    const { shirt, exercise } = activeReview;
    const counts = { confirm: statuses.R.reps[2], correct: correction.valueAsNumber, dismiss: null };
    const reps = counts[choice];
    const key = reviewKey(shirt, exercise);
    const saved = saveState((current) => ({
      ...current,
      verdicts: { ...current.verdicts, [key]: { choice, reps } }
    }));
    renderOverview();
    MeridianDialog.close(dialog);
    MeridianToast.show(saved ? 'Verdict saved to player history' : 'Verdict retained for this visit only',
      { type: saved ? 'success' : 'info' });
  });

  dialog.addEventListener('close', () => {
    byId('review-clip').querySelector('video')?.pause();
    byId('review-clip').replaceChildren();
    if (clipUrl) {
      URL.revokeObjectURL(clipUrl);
      clipUrl = undefined;
    }
    const button = document.querySelector('[data-review="' + reviewOpener.key + '"][data-source="' + reviewOpener.source + '"]');
    button?.focus();
    activeReview = undefined;
  });

  window.addEventListener('storage', (event) => {
    if ((event.key !== storageKey && event.key !== null) || temporaryState) return;
    state = loadState();
    renderOverview();
  });

  byId('programme-columns').innerHTML = '<tr><th scope="col">Player</th>'
    + exercises.map((exercise) => '<th scope="col">' + exercise + '</th>').join('') + '</tr>';
  byId('programme-legend').innerHTML = Object.entries(statuses).map(([code, status]) =>
    '<span class="chip">' + badge(code, true) + ' ' + status.label + '</span>'
  ).join('');
  renderSessions();
  renderOverview();
})();
