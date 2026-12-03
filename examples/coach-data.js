/* Fixtures and browser storage shared by the coach examples. */
(function () {
  'use strict';

  const drills = [
    { name: 'Warm-up', minutes: 12, intensity: 62, demand: [52, 20, 18, 58], time: 1, zones: [[0.35, 0.30], [0.35, 0.70], [0.50, 0.50]] },
    { name: 'Passing combinations', minutes: 12, intensity: 58, demand: [45, 12, 8, 70], time: 192, zones: [[0.30, 0.30], [0.45, 0.62], [0.60, 0.35]] },
    { name: 'Rondo 6v2', minutes: 14, intensity: 54, demand: [40, 8, 5, 96], time: 480, zones: [[0.35, 0.50], [0.65, 0.50]] },
    { name: 'Hexagon possession', minutes: 16, intensity: 82, demand: [74, 48, 40, 92], time: 1177, zones: [[0.50, 0.50], [0.42, 0.35], [0.58, 0.65]] },
    { name: 'Small-sided game', minutes: 22, intensity: 108, demand: [118, 92, 96, 112], time: 1800, zones: [[0.50, 0.48], [0.66, 0.30], [0.34, 0.66], [0.78, 0.58]] },
    { name: 'Finishing', minutes: 12, intensity: 46, demand: [38, 44, 52, 50], time: 2815, zones: [[0.86, 0.50], [0.72, 0.40], [0.72, 0.62]] }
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
  const pitchKey = 'meridian.pitch-example.v1';
  const planKey = 'meridian.weekly-plan.v1';

  function readSaved(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (error) {
      return {};
    }
  }

  function historyFor(saved, eventId) {
    return Array.isArray(saved[eventId]) ? saved[eventId] : [];
  }

  function stageOf(id, state) {
    return Number.isInteger(state[id]) && stages[state[id]] ? state[id] : plan[id].stage;
  }

  function pitchZoneScores(drill, layer, shift = 0) {
    const spread = { occupancy: 0.08, speed: 0.035, acceleration: 0.02 }[layer];
    const sizes = [0, 1, 2];
    const values = sizes.map((row) => sizes.map((column) => drill.zones.reduce((total, [x, y], index) => {
      const dx = (column + 0.5) / 3 - x - shift;
      const dy = (row + 0.5) / 3 - y;
      const weight = layer === 'speed' ? x : layer === 'acceleration' ? 1 / (index + 1) : 1;
      return total + weight * Math.exp(-(dx * dx + dy * dy) / spread);
    }, 0)));
    const max = Math.max(...values.flat());
    return values.map((row) => row.map((value) => Math.round(value / max * 100)));
  }

  window.MeridianCoachData = {
    categories, drills, flags, verdicts, pitchKey, historyFor,
    plan, stages, weeklyDates, planKey, stageOf, readSaved, pitchZoneScores
  };
})();
