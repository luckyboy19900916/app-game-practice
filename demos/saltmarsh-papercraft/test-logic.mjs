/** Run with: node test-logic.mjs (Node built-ins only). */
import assert from 'node:assert/strict';
import {
  SHEET_W, SHEET_D, SHEET_HALF_X, SHEET_HALF_Z, WALK_LIMIT_X, WALK_LIMIT_Z,
  START_POS, HERO_POS, NEAR_POS, FAR_DIST, NEAR_DIST, WALK_SPEED, STEP_DISTANCE,
  MAX_DT, MAX_QUERY_DISTANCE, ORBIT_AZ_MIN, ORBIT_AZ_MAX, ORBIT_EL_MIN, ORBIT_EL_MAX,
  smoothstep, isPointOnPaper, clampToWalkable, distanceToHeron, desiredFoldNorm,
  computeHeronKinematics, getBoardwalkPlanks, isOnBoardwalk, REED_CLUSTERS,
  computeReedAngleDeg, CAMERA_VIEWS, clampOrbit, setOrbitOffset, createD07State,
  setClickTarget, walkToggle, toggleView, handleKeyDown, handleKeyUp, clearKeys,
  stepState,
  FOLD_CLASS_SCALE, FOLD_TUNING, FOLD_EVENT, FOLD_EVENT_KINDS, FOLD_PIECE_IDS,
  createFoldPiece, stepFoldPiece, grabFoldPiece, setFoldHoldAngle, releaseFoldPiece,
  grabFold, setFoldHold, nudgeFoldHold, releaseFold, toggleFoldHold,
  WIND, createWind, triggerWind, windFrontX, windSweepSec, gustAt, windPeakTimeSec, advanceWind,
  computeReedWindSwingDeg, computeWingWindSwingDeg,
  TILT_SHIFT, parseDofEnabled, clampFocusY, computeTiltShiftRadius,
  paperEventPitch,
} from './d07-logic.mjs';

let passed = 0;
let failed = 0;
function test(name, run) {
  try {
    run();
    passed++;
    console.log(`PASS ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL ${name}\n${error.stack}`);
  }
}
function close(actual, expected, epsilon = 1e-10) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} != ${expected} (±${epsilon})`);
}
const pose = state => computeHeronKinematics(state.foldNorm);
const snapshot = state => JSON.stringify({ ...state, keys: [...state.keys] });
const focused = { isStageFocused: true };
function ticks(state, count = 600, azimuth = 0) {
  return Array.from({ length: count }, () => stepState(state, 1 / 60, azimuth));
}
function assertPosition(state, position) {
  close(state.player.x, position[0]);
  close(state.player.z, position[1]);
}
function assertWalkBounds(state) {
  assert.ok(Math.abs(state.player.x) <= WALK_LIMIT_X);
  assert.ok(Math.abs(state.player.z) <= WALK_LIMIT_Z);
  assert.ok(isPointOnPaper(state.player.x, state.player.z));
}

// ---------------------------------------------------------------------------
// Fold-piece measurement helpers (test-side only; the machine itself is pure).
// ---------------------------------------------------------------------------
const FOLD_DT = 1 / 240;
function recordPiece(piece, target, seconds, dt = FOLD_DT) {
  const count = Math.round(seconds / dt);
  const samples = [];
  for (let index = 1; index <= count; index++) {
    stepFoldPiece(piece, target, dt);
    samples.push([index * dt, piece.angle]);
  }
  return samples;
}
function localExtrema(samples) {
  const found = [];
  for (let index = 1; index < samples.length - 1; index++) {
    const before = samples[index - 1][1];
    const at = samples[index][1];
    const after = samples[index + 1][1];
    if ((at > before && at >= after) || (at < before && at <= after)) found.push(samples[index]);
  }
  return found;
}
function localMaxima(samples) {
  const found = [];
  for (let index = 1; index < samples.length - 1; index++) {
    const before = samples[index - 1][1];
    const at = samples[index][1];
    const after = samples[index + 1][1];
    if (at > before && at >= after) found.push(samples[index]);
  }
  return found;
}
/** First instant from which the flap never leaves the target again. */
function settleTime(samples, target) {
  for (let index = 0; index < samples.length; index++) {
    let settled = true;
    for (let scan = index; scan < samples.length; scan++) {
      if (Math.abs(samples[scan][1] - target) >= 1e-9) { settled = false; break; }
    }
    if (settled) return samples[index][0];
  }
  return Infinity;
}
function measureFold(piece, from, to, seconds = 2.4, dt = FOLD_DT) {
  const step = Math.abs(to - from);
  const samples = recordPiece(piece, to, seconds, dt);
  const reached = samples.find(([, angle]) => (to > from ? angle >= to : angle <= to));
  const peak = samples.reduce((best, [, angle]) => Math.max(best, angle), -Infinity);
  const trough = samples.reduce((best, [, angle]) => Math.min(best, angle), Infinity);
  const extrema = localExtrema(samples);
  const main = extrema.filter(([, angle]) => Math.abs(angle - to) >= 0.02 * step);
  const micro = extrema.filter(([, angle]) => {
    const distance = Math.abs(angle - to);
    return distance >= 0.002 * step && distance < 0.02 * step;
  });
  return {
    samples,
    step,
    riseSec: reached ? reached[0] : Infinity,
    overshoot: (peak - to) / step,
    trough,
    settleSec: settleTime(samples, to),
    mainCycles: main.length / 2,
    microCycles: micro.length / 2,
    flutterHz: main.length >= 3 ? 1 / (main[2][0] - main[0][0]) : 0,
    main,
    micro,
  };
}
function collectFoldEvents(state, frames = 900) {
  const events = [];
  for (let frame = 0; frame < frames; frame++) {
    stepState(state, 1 / 60, 0);
    for (const event of state.foldEvents) events.push({ ...event, frame });
  }
  return events;
}

test('folio dimensions, landmarks, and closed paper boundaries are exact', () => {
  assert.equal(SHEET_W, 10);
  assert.equal(SHEET_D, 6.4);
  assert.equal(SHEET_HALF_X, 5);
  assert.equal(SHEET_HALF_Z, 3.2);
  assert.equal(WALK_LIMIT_X, 4.45);
  assert.equal(WALK_LIMIT_Z, 2.65);
  assert.deepEqual(START_POS, [-3.6, 1.05]);
  assert.deepEqual(HERO_POS, [1.35, -0.58]);
  assert.deepEqual(NEAR_POS, [0.48, 0.12]);
  for (const x of [-5, 0, 5]) for (const z of [-3.2, 0, 3.2]) {
    assert.equal(isPointOnPaper(x, z), true);
  }
  for (const [x, z] of [[5.00001, 0], [-5.00001, 0], [0, 3.20001], [0, -3.20001], [NaN, 0], [Infinity, 0]]) {
    assert.equal(isPointOnPaper(x, z), false);
  }
  assert.deepEqual(clampToWalkable(99, -99), { x: 4.45, z: -2.65 });
  assert.deepEqual(clampToWalkable(-Infinity, Infinity), { x: -4.45, z: 2.65 });
  assert.deepEqual(clampToWalkable(0.4, -0.7), { x: 0.4, z: -0.7 });
});

test('distance and smoothstep endpoints, midpoint, and monotonicity', () => {
  close(distanceToHeron(...HERO_POS), 0);
  close(distanceToHeron(HERO_POS[0] + 3, HERO_POS[1] + 4), 5);
  close(distanceToHeron(...START_POS), Math.hypot(4.95, 1.63));
  assert.ok(distanceToHeron(...NEAR_POS) < 1.2);
  assert.equal(FAR_DIST, 3.65);
  assert.equal(NEAR_DIST, 1.20);
  assert.equal(desiredFoldNorm(100), 0);
  assert.equal(desiredFoldNorm(FAR_DIST), 0);
  assert.equal(desiredFoldNorm(NEAR_DIST), 1);
  assert.equal(desiredFoldNorm(-1), 1);
  close(desiredFoldNorm((FAR_DIST + NEAR_DIST) / 2), 0.5);
  assert.equal(smoothstep(-1), 0);
  assert.equal(smoothstep(2), 1);
  assert.equal(smoothstep(0.5), 0.5);
  let previous = 1;
  for (let distance = 0; distance <= 6; distance += 0.01) {
    const fold = desiredFoldNorm(distance);
    assert.ok(fold <= previous && fold >= 0 && fold <= 1);
    previous = fold;
  }
});

test('multi-hinge kinematics follow every formula and clamp inputs', () => {
  for (const fold of [0, 0.1, 0.12, 0.18, 0.26, 0.5, 0.67, 0.9, 0.94, 1]) {
    const actual = computeHeronKinematics(fold);
    assert.equal(actual.baseDeg, 3 + 85 * fold);
    close(actual.neckUnfurl, smoothstep((fold - 0.18) / 0.72));
    close(actual.wingSpread, smoothstep((fold - 0.26) / 0.68));
    close(actual.revealWarmth, smoothstep((fold - 0.12) / 0.55));
    assert.equal(actual.concealed, actual.baseDeg < 12);
    assert.equal(actual.bloomed, actual.baseDeg >= 80);
  }
  assert.deepEqual(computeHeronKinematics(-10), computeHeronKinematics(0));
  assert.deepEqual(computeHeronKinematics(10), computeHeronKinematics(1));
  assert.equal(computeHeronKinematics((12 - 3) / 85).concealed, false);
  assert.equal(computeHeronKinematics((80 - 3) / 85).bloomed, true);
});

test('16 gently curving planks cover the entrance and have rotated timber hit tests', () => {
  const planks = getBoardwalkPlanks();
  assert.equal(planks.length, 16);
  close(planks[0].x, -4.45);
  close(planks.at(-1).x, 0.25);
  close(planks.at(-1).z, 0.28);
  assert.equal(isOnBoardwalk(...START_POS), true);
  assert.equal(isOnBoardwalk(...NEAR_POS), false);
  assert.equal(isOnBoardwalk(3, 2), false);
  for (const [index, plank] of planks.entries()) {
    assert.equal(isOnBoardwalk(plank.x, plank.z), true);
    if (index) {
      assert.ok(plank.x > planks[index - 1].x);
      assert.ok(plank.z < planks[index - 1].z);
      assert.ok(Math.abs(plank.rotationY - planks[index - 1].rotationY) < 0.03);
    }
    const cos = Math.cos(plank.rotationY);
    const sin = Math.sin(plank.rotationY);
    for (const localX of [-plank.width / 2, plank.width / 2]) {
      for (const localZ of [-plank.depth / 2, plank.depth / 2]) {
        assert.equal(isPointOnPaper(
          plank.x + cos * localX + sin * localZ,
          plank.z - sin * localX + cos * localZ,
        ), true);
      }
    }
  }
  const plank = planks[8];
  const offsetPoint = distance => [
    plank.x + Math.sin(plank.rotationY) * distance,
    plank.z + Math.cos(plank.rotationY) * distance,
  ];
  assert.equal(isOnBoardwalk(...offsetPoint(plank.depth / 2 - 0.01)), true);
  assert.equal(isOnBoardwalk(...offsetPoint(plank.depth / 2 + 0.1)), false);
  planks[0].x = 100;
  assert.equal(getBoardwalkPlanks()[0].x, -4.45);
  assert.equal(isOnBoardwalk(-4.45, getBoardwalkPlanks()[0].z), true);
});

test('14 reeds frame the stage, cascade with proximity, and retain a poised horizon', () => {
  assert.equal(REED_CLUSTERS.length, 14);
  assert.equal(new Set(REED_CLUSTERS.map(cluster => cluster.id)).size, 14);
  for (const cluster of REED_CLUSTERS) {
    assert.equal(isPointOnPaper(cluster.x, cluster.z), true);
    assert.equal(isOnBoardwalk(cluster.x, cluster.z), false);
    assert.ok(distanceToHeron(cluster.x, cluster.z) > 1.2);
    assert.ok(cluster.height > 0);
    assert.ok(Object.isFrozen(cluster));
    if (cluster.kind === 'horizon') {
      const near = computeReedAngleDeg(cluster, cluster.x, cluster.z, 1);
      assert.ok(near >= 78 && near <= 86);
      assert.equal(computeReedAngleDeg(cluster, 100, 100, 0), near);
    } else {
      assert.equal(computeReedAngleDeg(cluster, 100, 100, 0), 16);
      assert.equal(computeReedAngleDeg(cluster, cluster.x, cluster.z, 0), 85);
      const halfway = computeReedAngleDeg(cluster, cluster.x + 1.55, cluster.z, 0);
      close(halfway, 50.5);
      const withBloom = computeReedAngleDeg(cluster, 100, 100, 1);
      assert.equal(withBloom, cluster.kind === 'hollow' ? 85 : 16);
      assert.ok(computeReedAngleDeg(cluster, 100, 100, 2) <= 85);
      assert.ok(computeReedAngleDeg(cluster, 100, 100, -1) >= 16);
    }
  }
});

test('camera presets have the requested directions and orbit limits', () => {
  assert.equal(CAMERA_VIEWS.path.viewIndex, 0);
  assert.equal(CAMERA_VIEWS.shore.viewIndex, 1);
  assert.ok(Math.sin(CAMERA_VIEWS.path.azimuth) < 0);
  assert.ok(Math.cos(CAMERA_VIEWS.path.azimuth) > 0);
  assert.ok(Math.sin(CAMERA_VIEWS.shore.azimuth) > 0);
  assert.ok(Math.cos(CAMERA_VIEWS.shore.azimuth) < 0);
  assert.ok(CAMERA_VIEWS.shore.elevation < CAMERA_VIEWS.path.elevation);
  for (const view of Object.values(CAMERA_VIEWS)) {
    assert.ok(view.distance > 0 && view.elevation > 0);
    assert.equal(view.lookTarget.length, 3);
    assert.ok(view.lookTarget.every(Number.isFinite));
    assert.ok(Object.isFrozen(view) && Object.isFrozen(view.lookTarget));
  }
  assert.deepEqual(clampOrbit(-99, 99), { orbitAz: -0.42, orbitEl: 0.20 });
  assert.deepEqual(clampOrbit(99, -99), { orbitAz: 0.42, orbitEl: -0.18 });
  assert.deepEqual(clampOrbit(0.1, -0.1), { orbitAz: 0.1, orbitEl: -0.1 });
  assert.equal(ORBIT_AZ_MIN, -0.42);
  assert.equal(ORBIT_AZ_MAX, 0.42);
  assert.equal(ORBIT_EL_MIN, -0.18);
  assert.equal(ORBIT_EL_MAX, 0.20);
});

test('far URL starts at exactly 3°, concealed, neck tucked, wings flush', () => {
  for (const query of ['', '?dist=far', '?dist=far&pose=near']) {
    const state = createD07State(query);
    assertPosition(state, START_POS);
    assert.equal(pose(state).baseDeg, 3.0);
    assert.equal(pose(state).concealed, true);
    assert.equal(pose(state).neckUnfurl, 0);
    assert.equal(pose(state).wingSpread, 0);
    assert.equal(pose(state).revealWarmth, 0);
    assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  }
});

test('both near URL hooks start at exactly 88° and full bloom without a startup chime', () => {
  for (const query of ['?dist=near', '?pose=near']) {
    const state = createD07State(query);
    assertPosition(state, NEAR_POS);
    assert.equal(pose(state).baseDeg, 88.0);
    assert.equal(pose(state).bloomed, true);
    assert.equal(pose(state).wingSpread, 1);
    assert.equal(pose(state).neckUnfurl, 1);
    assert.equal(pose(state).revealWarmth, 1);
    assert.ok(ticks(state, 10).every(event => !event.bloomTriggered && event.foldVelocity === 0));
  }
});

test('numeric distance, shore view, and reduced-motion query initialize immediately', () => {
  const state = createD07State('?dist=2.4&view=shore&reducedMotion=1');
  close(distanceToHeron(state.player.x, state.player.z), 2.4);
  assert.ok(pose(state).baseDeg > 15 && pose(state).baseDeg < 75);
  assert.equal(state.foldNorm, desiredFoldNorm(2.4));
  assert.equal(state.viewTarget, 1);
  assert.equal(state.viewBlend, 1);
  assert.equal(state.reducedMotion, true);
  assert.equal(stepState(state, 1 / 60).foldVelocity, 0);
});

test('numeric URLs preserve the HERO→START ray and clamp distance to walk bounds', () => {
  for (const distance of [0, 0.2, 1.2, 2.4, 3.65, 5.2, MAX_QUERY_DISTANCE]) {
    const state = createD07State(`?dist=${distance}`);
    close(distanceToHeron(state.player.x, state.player.z), distance);
    const dx = state.player.x - HERO_POS[0];
    const dz = state.player.z - HERO_POS[1];
    close(dx * (START_POS[1] - HERO_POS[1]) - dz * (START_POS[0] - HERO_POS[0]), 0);
    assertWalkBounds(state);
    assert.equal(state.foldNorm, desiredFoldNorm(distanceToHeron(state.player.x, state.player.z)));
  }
  assertPosition(createD07State('?dist=-5'), HERO_POS);
  const maximum = createD07State('?dist=1000');
  close(distanceToHeron(maximum.player.x, maximum.player.z), MAX_QUERY_DISTANCE);
  close(maximum.player.x, -WALK_LIMIT_X);
  assertWalkBounds(maximum);
});

test('query parsing handles encoding, invalid values, defaults, and system preference', () => {
  for (const query of ['?dist=', '?dist=nope', '?dist=Infinity', '?dist=NaN', '?unrelated=near']) {
    assertPosition(createD07State(query), START_POS);
  }
  close(distanceToHeron(...Object.values(createD07State('?dist=%202.4%20').player)), 2.4);
  assertPosition(createD07State('?dist=nope&pose=near'), NEAR_POS);
  for (const query of ['?reducedMotion=1', '?reducedMotion=true', '?reducedMotion=TRUE']) {
    assert.equal(createD07State(query).reducedMotion, true);
  }
  for (const query of ['', '?reducedMotion=0', '?reducedMotion=false', '?reducedMotion=no']) {
    assert.equal(createD07State(query).reducedMotion, false);
    assert.equal(createD07State(query, true).reducedMotion, true);
  }
  assert.equal(createD07State('?view=path').viewBlend, 0);
  assert.equal(createD07State('?view=unknown').viewTarget, 0);
});

test('off-paper clicks return the exact rejection and leave the entire state untouched', () => {
  for (const query of ['?dist=far', '?dist=2.4', '?dist=near&reducedMotion=1']) {
    const state = createD07State(query);
    setClickTarget(state, 1, 1);
    for (const [x, z] of [[5.2, 0], [0, -3.5], [-5.2, 0], [0, 3.5], [NaN, 0], [0, Infinity]]) {
      const before = snapshot(state);
      const player = state.player;
      const target = state.target;
      assert.deepEqual(setClickTarget(state, x, z), { accepted: false, offPaper: true });
      assert.equal(snapshot(state), before);
      assert.equal(state.player, player);
      assert.equal(state.target, target);
    }
  }
});

test('paper-edge clicks are accepted, clamp only the target, and walk smoothly', () => {
  const state = createD07State();
  const before = snapshot(state);
  assert.deepEqual(setClickTarget(state, 5, -3.2), { accepted: true, offPaper: false });
  assert.deepEqual(state.target, { x: WALK_LIMIT_X, z: -WALK_LIMIT_Z });
  assertPosition(state, START_POS);
  assert.equal(state.foldNorm, JSON.parse(before).foldNorm);
  stepState(state, 1 / 60, 0);
  close(Math.hypot(state.player.x - START_POS[0], state.player.z - START_POS[1]), WALK_SPEED / 60);
  ticks(state, 600);
  assertPosition(state, [WALK_LIMIT_X, -WALK_LIMIT_Z]);
  assert.equal(state.target, null);
  assertWalkBounds(state);
});

test('60Hz approach fully blooms, chimes once, reports crease speed, and settles exactly', () => {
  const state = createD07State('?dist=far');
  setClickTarget(state, ...NEAR_POS);
  assertPosition(state, START_POS);
  const events = ticks(state);
  assertPosition(state, NEAR_POS);
  assert.equal(pose(state).baseDeg, 88);
  assert.equal(events.filter(event => event.bloomTriggered).length, 1);
  assert.ok(events.some(event => event.foldVelocity > 0));
  assert.ok(events.slice(-60).every(event => event.foldVelocity === 0));
  assert.ok(events.some(event => event.stepEvent?.onBoardwalk));
  assert.equal(state.target, null);
  setClickTarget(state, ...START_POS);
  const returnEvents = ticks(state);
  assertPosition(state, START_POS);
  assert.equal(pose(state).baseDeg, 3);
  assert.equal(pose(state).concealed, true);
  assert.ok(returnEvents.some(event => event.foldVelocity < 0));
  assert.ok(returnEvents.slice(-60).every(event => event.foldVelocity === 0));
  assert.equal(returnEvents.filter(event => event.bloomTriggered).length, 0);
  setClickTarget(state, ...NEAR_POS);
  assert.equal(ticks(state).filter(event => event.bloomTriggered).length, 1);
});

test('crease velocity is the signed angular change per second', () => {
  const state = createD07State('?dist=2.4');
  setClickTarget(state, ...NEAR_POS);
  for (let index = 0; index < 180; index++) {
    const angle = pose(state).baseDeg;
    const event = stepState(state, 1 / 60);
    close(event.foldVelocity, (pose(state).baseDeg - angle) * 60, 1e-9);
    assert.equal(event.foldVelocity, state.foldVelocity);
    assert.ok(state.foldNorm >= 0 && state.foldNorm <= 1);
  }
});

test('bloom hysteresis requires a new excursion below 40° before another 80° crossing', () => {
  const state = createD07State('?reducedMotion=1');
  setClickTarget(state, ...NEAR_POS);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, true);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  setClickTarget(state, HERO_POS[0] - 2, HERO_POS[1]);
  assert.ok(pose(state).baseDeg > 40 && pose(state).baseDeg < 80);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  setClickTarget(state, ...NEAR_POS);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  setClickTarget(state, ...START_POS);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  setClickTarget(state, ...NEAR_POS);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, true);
  assert.ok(ticks(state, 120).every(event => !event.bloomTriggered));
});

test('focus and modifier guards are strict no-ops for both movement and view input', () => {
  const state = createD07State();
  setClickTarget(state, ...NEAR_POS);
  for (const options of [
    {}, { isStageFocused: false }, { ...focused, ctrlKey: true },
    { ...focused, metaKey: true }, { ...focused, altKey: true },
  ]) {
    for (const key of ['ArrowRight', 'v', 'w']) {
      const before = snapshot(state);
      assert.deepEqual(handleKeyDown(state, key, options), { handled: false });
      assert.equal(snapshot(state), before);
    }
  }
  const stationary = createD07State();
  handleKeyDown(stationary, 'ArrowRight', { isStageFocused: false });
  handleKeyDown(stationary, 'v', { isStageFocused: false });
  ticks(stationary, 60);
  assertPosition(stationary, START_POS);
  assert.equal(stationary.viewTarget, 0);
});

test('focused movement clears a click, V ignores repeat, and blur stops movement immediately', () => {
  const state = createD07State();
  setClickTarget(state, ...NEAR_POS);
  assert.deepEqual(handleKeyDown(state, 'ArrowRight', focused), { handled: true, action: 'move' });
  assert.equal(state.target, null);
  assert.ok(state.keys.has('arrowright'));
  stepState(state, 1 / 60, 0);
  assert.ok(state.player.x > START_POS[0]);
  assert.deepEqual(handleKeyDown(state, 'V', focused), { handled: true, action: 'toggleView' });
  assert.equal(state.viewTarget, 1);
  const beforeRepeat = snapshot(state);
  assert.deepEqual(handleKeyDown(state, 'v', { ...focused, repeat: true }), { handled: false });
  assert.equal(snapshot(state), beforeRepeat);
  assert.deepEqual(handleKeyDown(state, 'Escape', focused), { handled: false });
  clearKeys(state);
  assert.equal(state.keys.size, 0);
  const stopped = { ...state.player };
  ticks(state, 60, 0);
  assert.deepEqual(state.player, stopped);
  clearKeys(state); // Both blur handlers may fire; clearing twice is harmless.
  assert.deepEqual(handleKeyUp(state, 'ArrowRight'), { handled: false });
});

test('all WASD/arrow keys move camera-relatively, normalize diagonals, and release case-insensitively', () => {
  for (const [key, dx, dz] of [
    ['w', 0, -1], ['ArrowUp', 0, -1], ['s', 0, 1], ['ArrowDown', 0, 1],
    ['a', -1, 0], ['ArrowLeft', -1, 0], ['d', 1, 0], ['ArrowRight', 1, 0],
  ]) {
    const state = createD07State();
    handleKeyDown(state, key, focused);
    stepState(state, 1 / 60, 0);
    close(state.player.x - START_POS[0], dx * WALK_SPEED / 60);
    close(state.player.z - START_POS[1], dz * WALK_SPEED / 60);
    assert.deepEqual(handleKeyUp(state, key.toUpperCase()), { handled: true });
    assert.equal(state.keys.size, 0);
  }
  const diagonal = createD07State();
  for (const key of ['w', 'd', 'ArrowUp']) handleKeyDown(diagonal, key, focused);
  stepState(diagonal, 1 / 60, 0);
  close(Math.hypot(diagonal.player.x - START_POS[0], diagonal.player.z - START_POS[1]), WALK_SPEED / 60);
  const rotated = createD07State();
  handleKeyDown(rotated, 'w', focused);
  stepState(rotated, 1 / 60, Math.PI / 2);
  close(rotated.player.x - START_POS[0], -WALK_SPEED / 60);
  close(rotated.player.z, START_POS[1]);
  const opposing = createD07State();
  for (const key of ['w', 's', 'a', 'd']) handleKeyDown(opposing, key, focused);
  ticks(opposing, 60);
  assertPosition(opposing, START_POS);
});

test('movement stays within walk bounds and pushing a boundary emits no footsteps', () => {
  const state = createD07State();
  handleKeyDown(state, 'd', focused);
  ticks(state, 600, 0);
  assert.equal(state.player.x, WALK_LIMIT_X);
  assertWalkBounds(state);
  assert.ok(ticks(state, 60, 0).every(event => event.stepEvent === null));
  clearKeys(state);
  handleKeyDown(state, 's', focused);
  ticks(state, 600, 0);
  assert.equal(state.player.z, WALK_LIMIT_Z);
  assertWalkBounds(state);
});

test('footsteps measure real distance at 0.48 units and distinguish timber from marsh', () => {
  assert.equal(STEP_DISTANCE, 0.48);
  const state = createD07State();
  setClickTarget(state, 3.0, 2.0);
  const distance = Math.hypot(3 - START_POS[0], 2 - START_POS[1]);
  const events = ticks(state).filter(event => event.stepEvent).map(event => event.stepEvent);
  assert.equal(events.length, Math.floor(distance / STEP_DISTANCE));
  assert.ok(events.some(event => event.onBoardwalk));
  assert.ok(events.some(event => !event.onBoardwalk));
  assert.ok(events.every(event => typeof event.onBoardwalk === 'boolean'));
  assert.ok(ticks(state, 60).every(event => event.stepEvent === null));
});

test('normal walkToggle walks toward near, then returns to the entrance', () => {
  const state = createD07State();
  walkToggle(state);
  assertPosition(state, START_POS);
  assert.deepEqual(state.target, { x: NEAR_POS[0], z: NEAR_POS[1] });
  ticks(state);
  walkToggle(state);
  assert.deepEqual(state.target, { x: START_POS[0], z: START_POS[1] });
  ticks(state);
  assertPosition(state, START_POS);
  assert.equal(pose(state).baseDeg, 3);
});

test('reduced-motion clicks and walkToggle snap immediately with no prolonged animation', () => {
  const state = createD07State('?reducedMotion=true');
  setClickTarget(state, ...NEAR_POS);
  assertPosition(state, NEAR_POS);
  assert.equal(pose(state).baseDeg, 88);
  assert.equal(state.target, null);
  const first = stepState(state, 1 / 60);
  assert.equal(first.foldVelocity, 0);
  assert.equal(first.stepEvent, null);
  assert.equal(first.bloomTriggered, true);
  walkToggle(state);
  assertPosition(state, START_POS);
  assert.equal(pose(state).baseDeg, 3);
  assert.equal(stepState(state, 1 / 60).foldVelocity, 0);
  walkToggle(state);
  assertPosition(state, NEAR_POS);
  assert.equal(pose(state).baseDeg, 88);
  assert.equal(stepState(state, 1 / 60).foldVelocity, 0);
  assert.ok(ticks(state).every(event => event.foldVelocity === 0 && event.stepEvent === null));
  const keyboard = createD07State('?reducedMotion=1');
  handleKeyDown(keyboard, 'd', focused);
  const events = ticks(keyboard, 120, 0);
  assert.ok(events.every(event => event.foldVelocity === 0));
  assert.equal(keyboard.foldNorm, desiredFoldNorm(distanceToHeron(keyboard.player.x, keyboard.player.z)));
});

test('view changes damp smoothly, recenter orbit gently, and settle exactly', () => {
  const state = createD07State();
  setOrbitOffset(state, 2, -2);
  assert.equal(state.orbitAz, 0.42);
  assert.equal(state.orbitEl, -0.18);
  toggleView(state);
  assert.equal(state.viewTarget, 1);
  assert.equal(state.viewBlend, 0);
  assert.equal(state.orbitAz, 0.42);
  stepState(state, 1 / 60);
  assert.ok(state.viewBlend > 0 && state.viewBlend < 1);
  assert.ok(state.orbitAz > 0 && state.orbitAz < 0.42);
  assert.ok(state.orbitEl < 0 && state.orbitEl > -0.18);
  ticks(state, 240);
  assert.equal(state.viewBlend, 1);
  assert.equal(state.orbitAz, 0);
  assert.equal(state.orbitEl, 0);
  toggleView(state);
  ticks(state, 240);
  assert.equal(state.viewBlend, 0);
  toggleView(state);
  setOrbitOffset(state, 0.2, 0.1);
  ticks(state, 30);
  assert.equal(state.orbitAz, 0.2);
  assert.equal(state.orbitEl, 0.1);
  state.orbitAz = 99;
  state.orbitEl = -99;
  stepState(state, 1 / 60);
  assert.equal(state.orbitAz, ORBIT_AZ_MAX);
  assert.equal(state.orbitEl, ORBIT_EL_MIN);
});

test('reduced-motion view toggle snaps the view blend and orbit on both transitions', () => {
  const state = createD07State('?reducedMotion=1');
  setOrbitOffset(state, 0.4, 0.2);
  toggleView(state);
  assert.equal(state.viewTarget, 1);
  assert.equal(state.viewBlend, 1);
  assert.equal(state.orbitAz, 0);
  assert.equal(state.orbitEl, 0);
  toggleView(state);
  assert.equal(state.viewTarget, 0);
  assert.equal(state.viewBlend, 0);
});

test('dt is capped at 50ms; zero, negative, and nonfinite dt do not advance motion', () => {
  assert.equal(MAX_DT, 0.05);
  const first = createD07State();
  const second = createD07State();
  for (const state of [first, second]) {
    setClickTarget(state, ...NEAR_POS);
    toggleView(state);
  }
  assert.deepEqual(stepState(first, 10), stepState(second, 0.05));
  assert.equal(snapshot(first), snapshot(second));
  for (const dt of [0, -1, NaN, Infinity, -Infinity]) {
    const before = snapshot(first);
    const event = stepState(first, dt);
    assert.equal(snapshot(first), before);
    assert.deepEqual(event, { stepEvent: null, bloomTriggered: false, foldVelocity: 0 });
  }
});

test('variable frame durations remain bounded through repeated target reversals', () => {
  const state = createD07State();
  for (let frame = 0; frame < 1200; frame++) {
    if (frame % 120 === 0) setClickTarget(state, ...(frame % 240 === 0 ? NEAR_POS : START_POS));
    const event = stepState(state, [1 / 120, 1 / 60, 0.05, 0.2][frame % 4]);
    assertWalkBounds(state);
    assert.ok(Number.isFinite(event.foldVelocity));
    assert.ok(state.foldNorm >= 0 && state.foldNorm <= 1);
    assert.ok(state.viewBlend >= 0 && state.viewBlend <= 1);
  }
});

test('separate instances do not alias and identical inputs yield identical results', () => {
  const a = createD07State('?dist=2.4&view=shore');
  const b = createD07State('?dist=2.4&view=shore');
  const idle = createD07State();
  const beforeIdle = snapshot(idle);
  assert.notEqual(a.player, b.player);
  assert.notEqual(a.keys, b.keys);
  for (let frame = 0; frame < 600; frame++) {
    for (const state of [a, b]) {
      if (frame === 0) setClickTarget(state, ...NEAR_POS);
      if (frame === 120) toggleView(state);
      if (frame === 200) handleKeyDown(state, 's', focused);
      if (frame === 260) clearKeys(state);
      if (frame === 300) walkToggle(state);
    }
    assert.deepEqual(stepState(a, 1 / 60, 0.4), stepState(b, 1 / 60, 0.4));
    assert.equal(snapshot(a), snapshot(b));
  }
  assert.equal(snapshot(idle), beforeIdle);
  assert.ok(Object.isFrozen(START_POS) && Object.isFrozen(HERO_POS) && Object.isFrozen(NEAR_POS));
});

// ---------------------------------------------------------------------------
// G1 · Fold feel: overshoot, flutter, page-slam rebounds, nesting, size classes.
// ---------------------------------------------------------------------------
test('wing piece rises within 0.25s, overshoots 12-20%, flutters 4-7Hz for 2-3 cycles, settles 0.6-1.1s', () => {
  const wing = createFoldPiece('small', 0);
  const measured = measureFold(wing, 0, 1);
  assert.ok(measured.riseSec > 0 && measured.riseSec <= 0.25, `rise ${measured.riseSec}s`);
  assert.ok(measured.overshoot >= 0.12 && measured.overshoot <= 0.20, `overshoot ${measured.overshoot}`);
  assert.ok(measured.flutterHz >= 4 && measured.flutterHz <= 7, `flutter ${measured.flutterHz}Hz`);
  assert.ok(measured.mainCycles >= 2 && measured.mainCycles <= 3, `cycles ${measured.mainCycles}`);
  assert.ok(measured.settleSec >= 0.6 && measured.settleSec <= 1.1, `settle ${measured.settleSec}s`);
  // The overshoot is a real excursion past the stop, and the flap ends exactly on it.
  assert.ok(measured.samples.every(([, angle]) => angle >= 0 && angle <= FOLD_TUNING.holdMax));
  assert.equal(wing.angle, 1);
  assert.equal(wing.phase, 'settled');
  assert.equal(wing.velocity, 0);
});

test('the main flutter is followed by a distinct secondary micro-flutter that also dies out', () => {
  const wing = createFoldPiece('small', 0);
  const measured = measureFold(wing, 0, 1);
  assert.ok(measured.microCycles >= 1, `micro cycles ${measured.microCycles}`);
  assert.ok(measured.microCycles <= measured.mainCycles);
  // Micro-flutter is an order of magnitude smaller than the main flutter and strictly after it.
  const lastMain = measured.main.at(-1)[0];
  assert.ok(measured.micro.every(([time]) => time > lastMain));
  const microPeak = Math.max(...measured.micro.map(([, angle]) => Math.abs(angle - 1)));
  const mainPeak = Math.max(...measured.main.map(([, angle]) => Math.abs(angle - 1)));
  assert.ok(microPeak < mainPeak * 0.2, `micro ${microPeak} vs main ${mainPeak}`);
  assert.ok(microPeak > 0.002, 'micro-flutter is above the 0.2% perceptibility floor');
  // The envelope reaches exactly zero: nothing rings on after the plan duration.
  assert.equal(measured.samples.at(-1)[1], 1);
});

test('retreating is a soft fall with exactly 2 page-slam rebounds, each under 3%', () => {
  const wing = createFoldPiece('small', 0);
  recordPiece(wing, 1, 1.4);
  assert.equal(wing.angle, 1);
  const samples = recordPiece(wing, 0, 1.4);
  const step = 1;
  // The fall ends with velocity, so the contact instant is analytic, not sampled.
  const contactSec = FOLD_TUNING.fallSec / FOLD_CLASS_SCALE.small;
  const beforeContact = samples.filter(([time]) => time <= contactSec);
  assert.ok(beforeContact.length > 20, 'the fall is sampled');
  assert.ok(beforeContact.every(([, angle]) => angle >= 0 && angle <= 1),
    'the fall stays between the open stop and the page');
  assert.ok(beforeContact.at(-1)[1] < 0.05, 'the flap is nearly flat at contact');
  // Soft fall: it never dips below the page and never overshoots past the closed stop.
  assert.ok(samples.every(([, angle]) => angle >= -1e-12));
  const afterContact = samples.filter(([time]) => time > contactSec);
  const bounces = localMaxima(afterContact).filter(([, angle]) => angle > 1e-9);
  assert.equal(bounces.length, 2, `expected 2 rebounds, saw ${bounces.length}`);
  for (const [time, angle] of bounces) {
    assert.ok(angle / step < 0.03, `rebound ${angle / step} at ${time}s must stay under 3%`);
    assert.ok(angle / step > 0, 'rebound is a real lift off the page');
  }
  assert.ok(bounces[0][1] > bounces[1][1], 'the second rebound is smaller than the first');
  assert.ok(bounces[1][0] - bounces[0][0] > 0.05, 'rebounds are separated in time, not a buzz');
  const settle = settleTime(samples, 0);
  assert.ok(settle < 1.0, `page slam settles in ${settle}s`);
  assert.equal(wing.angle, 0);
});

test('wing and neck unfold with at least 40ms of nested lag', () => {
  const wing = createFoldPiece('small', 0);
  const neck = createFoldPiece('large', FOLD_TUNING.nestedLagSec);
  assert.ok(FOLD_TUNING.nestedLagSec >= 0.04);
  const wingSamples = recordPiece(wing, 1, 2.0);
  const neckSamples = recordPiece(neck, 1, 2.0);
  const onset = samples => samples.find(([, angle]) => angle > 1e-6)[0];
  const wingOnset = onset(wingSamples);
  const neckOnset = onset(neckSamples);
  assert.ok(neckOnset - wingOnset >= 0.04, `nested lag ${neckOnset - wingOnset}s`);
  // The lag is a start offset, not a slower curve: both still land on the stop.
  assert.equal(wing.angle, 1);
  assert.equal(neck.angle, 1);
  // Measured from its own onset the neck still rises fast.
  assert.ok(neckOnset - wingOnset < 0.25);
});

test('large pieces are slower than small pieces at a frequency ratio of about 1.14 : 0.88', () => {
  assert.equal(FOLD_CLASS_SCALE.small, 1.14);
  assert.equal(FOLD_CLASS_SCALE.large, 0.88);
  // Sampled at 2400Hz so the extrema times are not quantized by the frame clock.
  const fine = 1 / 2400;
  const small = measureFold(createFoldPiece('small', 0), 0, 1, 2.4, fine);
  const large = measureFold(createFoldPiece('large', 0), 0, 1, 2.4, fine);
  assert.ok(small.flutterHz > large.flutterHz);
  assert.ok(small.riseSec < large.riseSec);
  const measuredRatio = small.flutterHz / large.flutterHz;
  const configuredRatio = FOLD_CLASS_SCALE.small / FOLD_CLASS_SCALE.large;
  assert.ok(Math.abs(measuredRatio - configuredRatio) < 0.02, `ratio ${measuredRatio} vs ${configuredRatio}`);
  // Both classes stay inside the authored 4-7Hz flutter window.
  assert.ok(small.flutterHz >= 4 && small.flutterHz <= 7);
  assert.ok(large.flutterHz >= 4 && large.flutterHz <= 7);
  // Overshoot is a property of the strut, not of the flap size.
  assert.ok(Math.abs(small.overshoot - large.overshoot) < 0.01);
});

// ---------------------------------------------------------------------------
// G1 · Hand-held folds.
// ---------------------------------------------------------------------------
test('a hand-held wing parks at any angle, holds it for over a second, and springs back within 1s', () => {
  for (const parked of [0, 0.17, 0.42, 0.73, 1, 1.25]) {
    const wing = createFoldPiece('small', 0);
    recordPiece(wing, 1, 1.4);
    const grabbed = grabFoldPiece(wing, parked);
    assert.equal(grabbed, parked);
    // Held for 1.25s: the angle must not drift by a single ulp.
    const before = wing.angle;
    for (let frame = 0; frame < 300; frame++) {
      const events = stepFoldPiece(wing, 1, FOLD_DT);
      assert.equal(events, 0, 'a held flap emits no motion events');
      assert.equal(wing.angle, before);
      assert.equal(wing.velocity, 0);
    }
    assert.equal(wing.phase, 'held');
    assert.equal(releaseFoldPiece(wing), true);
    const samples = recordPiece(wing, 1, 1.5);
    const settle = settleTime(samples, 1);
    assert.ok(settle <= 1.0, `parked at ${parked}, settles in ${settle}s`);
    assert.equal(wing.angle, 1);
    // Releasing a held flap never re-applies the nested lag.
    if (parked !== 1) {
      assert.ok(samples.find(([, angle]) => angle !== parked)[0] < 0.02, 'release moves immediately');
    }
  }
});

test('hold angle is clamped to the physical flap range and only moves while held', () => {
  const wing = createFoldPiece('small', 0);
  recordPiece(wing, 1, 1.4);
  assert.equal(setFoldHoldAngle(wing, 0.5), 1, 'no hold, no change');
  grabFoldPiece(wing, 0.5);
  assert.equal(setFoldHoldAngle(wing, -3), 0);
  assert.equal(setFoldHoldAngle(wing, 9), FOLD_TUNING.holdMax);
  assert.equal(setFoldHoldAngle(wing, 0.63), 0.63);
  assert.equal(releaseFoldPiece(wing), true);
  assert.equal(releaseFoldPiece(wing), false, 'double release is a no-op');
});

test('state-level grab, nudge and release drive the wing piece and leave walking intact', () => {
  const state = createD07State('?dist=near&wind=0');
  assert.equal(state.foldHold, null);
  assert.equal(grabFold(state, 'wing', 0.4), 0.4);
  assert.equal(state.foldHold, 'wing');
  assert.equal(setFoldHold(state, 0.66), 0.66);
  assert.equal(nudgeFoldHold(state, 1), 0.66 + FOLD_TUNING.holdNudge);
  assert.equal(nudgeFoldHold(state, -1), 0.66);
  for (let frame = 0; frame < 90; frame++) stepState(state, 1 / 60, 0);
  assert.equal(state.pieces.wing.angle, 0.66, 'parked for 1.5s');
  // Walking and the base hinge are untouched by a held flap.
  handleKeyDown(state, 's', focused);
  const beforeZ = state.player.z;
  stepState(state, 1 / 60, 0);
  assert.ok(state.player.z > beforeZ);
  clearKeys(state);
  assert.equal(releaseFold(state), true);
  assert.equal(state.foldHold, null);
  for (let frame = 0; frame < 90; frame++) stepState(state, 1 / 60, 0);
  assert.equal(state.pieces.wing.angle, 1, 'springs back to the latched stop');
});

test('keyboard fold-hold and gust keys work, and every existing keyboard operation still completes', () => {
  const state = createD07State('?wind=0');
  assert.deepEqual(handleKeyDown(state, 'f', focused), { handled: true, action: 'toggleFoldHold' });
  assert.equal(state.foldHold, 'wing');
  assert.deepEqual(handleKeyDown(state, ']', focused), { handled: true, action: 'nudgeFoldHold' });
  const raised = state.pieces.wing.angle;
  assert.ok(raised > 0, 'the bracket key raises the held flap off the page');
  assert.deepEqual(handleKeyDown(state, '[', focused), { handled: true, action: 'nudgeFoldHold' });
  assert.ok(state.pieces.wing.angle < raised, 'the other bracket key lowers it again');
  assert.deepEqual(handleKeyDown(state, 'f', { ...focused, repeat: true }), { handled: false });
  assert.equal(state.foldHold, 'wing', 'key repeat never toggles the hold');
  // Movement and view keys are unaffected while a flap is held.
  assert.deepEqual(handleKeyDown(state, 'd', focused), { handled: true, action: 'move' });
  assert.deepEqual(handleKeyDown(state, 'v', focused), { handled: true, action: 'toggleView' });
  assert.equal(state.viewTarget, 1);
  clearKeys(state);
  assert.deepEqual(handleKeyDown(state, 'f', focused), { handled: true, action: 'toggleFoldHold' });
  assert.equal(state.foldHold, null);
  assert.deepEqual(handleKeyDown(state, '[', focused), { handled: false });
  assert.deepEqual(handleKeyDown(state, 'g', focused), { handled: true, action: 'triggerWind', started: true });
  assert.equal(state.wind.active, true);
  // A full keyboard journey still completes: walk in by keys alone and bloom.
  handleKeyDown(state, 'd', focused);
  ticks(state, 148, 0);
  clearKeys(state);
  handleKeyDown(state, 'w', focused);
  ticks(state, 34, 0);
  clearKeys(state);
  ticks(state, 120, 0);
  assert.ok(pose(state).baseDeg >= 80, `keyboard approach reaches ${pose(state).baseDeg} deg`);
  assert.equal(state.pieces.wing.angle, 1);
  assert.equal(state.pieces.neck.angle, 1);
});

// ---------------------------------------------------------------------------
// G1 · Wind as a readable event.
// ---------------------------------------------------------------------------
test('the gust front sweeps left to right: leftmost reeds peak at least 0.6s before the rightmost', () => {
  const wind = createWind(false);
  assert.equal(gustAt(wind, 0, 0), 0);
  assert.equal(windFrontX(wind), null);
  assert.equal(triggerWind(wind), true);
  assert.equal(triggerWind(wind), false, 'a gust already in flight is not restarted');
  const swinging = REED_CLUSTERS.filter(cluster => cluster.kind !== 'horizon');
  const leftmost = swinging.reduce((best, cluster) => (cluster.x < best.x ? cluster : best));
  const rightmost = swinging.reduce((best, cluster) => (cluster.x > best.x ? cluster : best));
  const peakTime = new Map();
  const peakSwing = new Map();
  for (let frame = 0; frame < 900; frame++) {
    for (const cluster of swinging) {
      const swing = computeReedWindSwingDeg(wind, cluster);
      if (swing > (peakSwing.get(cluster.id) ?? 0)) {
        peakSwing.set(cluster.id, swing);
        peakTime.set(cluster.id, wind.clock);
      }
    }
    advanceWind(wind, 1 / 240);
  }
  assert.ok(peakTime.get(rightmost.id) - peakTime.get(leftmost.id) >= 0.6,
    `delta ${peakTime.get(rightmost.id) - peakTime.get(leftmost.id)}s`);
  // Every cluster peaks exactly when the (slightly warped) front crosses it.
  for (const cluster of swinging) {
    const expected = windPeakTimeSec(cluster.x, cluster.z);
    assert.ok(Math.abs(peakTime.get(cluster.id) - expected) <= 1.5 / 240,
      `${cluster.id} peaked at ${peakTime.get(cluster.id)}s, front passes at ${expected}s`);
  }
  // The warped front still advances monotonically along the sheet.
  const ordered = [...swinging].sort((a, b) => a.x - b.x);
  for (let index = 1; index < ordered.length; index++) {
    assert.ok(windPeakTimeSec(ordered[index].x, ordered[index].z)
      > windPeakTimeSec(ordered[index - 1].x, ordered[index - 1].z) - 0.2);
  }
  assert.equal(wind.active, false, 'the gust leaves the sheet');
});

test('reeds bow at least 3x harder than the heron wing piece under the same gust', () => {
  const wind = createWind(false);
  triggerWind(wind);
  let reedPeak = 0;
  let wingPeak = 0;
  for (let frame = 0; frame < 900; frame++) {
    for (const cluster of REED_CLUSTERS) {
      if (cluster.kind !== 'horizon') reedPeak = Math.max(reedPeak, computeReedWindSwingDeg(wind, cluster));
    }
    wingPeak = Math.max(wingPeak, computeWingWindSwingDeg(wind));
    advanceWind(wind, 1 / 240);
  }
  assert.ok(reedPeak > 0 && wingPeak > 0);
  assert.ok(reedPeak >= 3 * wingPeak, `reed ${reedPeak}deg vs wing ${wingPeak}deg`);
  assert.ok(reedPeak <= 90 && wingPeak <= 90, 'swing stays physically plausible');
});

test('gust strength is a travelling lobe that peaks exactly when the front passes a position', () => {
  const wind = createWind(false);
  triggerWind(wind);
  for (const [x, z] of [[-3.95, 2.22], [0.15, -1.35], [3.85, -1.10]]) {
    const peakAt = windPeakTimeSec(x, z);
    assert.ok(peakAt > 0 && peakAt < windSweepSec() + 1);
    wind.clock = peakAt;
    assert.ok(gustAt(wind, x, z) > 0.999, `gust at peak is ${gustAt(wind, x, z)}`);
    wind.clock = peakAt + WIND.gustWidth * 3 / WIND.speed;
    assert.ok(gustAt(wind, x, z) < 0.01, 'the lobe has passed');
    wind.clock = peakAt - WIND.gustWidth * 3 / WIND.speed;
    assert.ok(gustAt(wind, x, z) < 0.01, 'the lobe has not arrived');
  }
});

// ---------------------------------------------------------------------------
// G1 · Tilt-shift depth of field.
// ---------------------------------------------------------------------------
test('tilt-shift radius is exactly zero inside the focal band and grows monotonically outside it', () => {
  const focus = 0.5;
  for (let y = focus - TILT_SHIFT.bandHalf; y <= focus + TILT_SHIFT.bandHalf + 1e-12; y += 0.001) {
    assert.equal(computeTiltShiftRadius(y, focus), 0, `in-band y=${y}`);
  }
  let previous = 0;
  let strictlyIncreasing = 0;
  for (let distance = 0; distance <= 0.5; distance += 0.0005) {
    const radius = computeTiltShiftRadius(focus + distance, focus);
    assert.ok(radius >= previous, `radius must not shrink at distance ${distance}`);
    if (radius > previous) strictlyIncreasing++;
    previous = radius;
  }
  assert.ok(strictlyIncreasing > 100, 'the ramp is genuinely increasing, not a step');
  assert.equal(computeTiltShiftRadius(0, focus), TILT_SHIFT.maxRadius);
  assert.equal(computeTiltShiftRadius(1, focus), TILT_SHIFT.maxRadius);
  // The focal band is symmetric: the miniature look does not lean to one side.
  for (const distance of [0.1, 0.2, 0.35]) {
    close(computeTiltShiftRadius(focus + distance, focus), computeTiltShiftRadius(focus - distance, focus));
  }
  assert.ok(clampFocusY(-5) === TILT_SHIFT.focusMin && clampFocusY(5) === TILT_SHIFT.focusMax);
  assert.ok(TILT_SHIFT.focusMin > TILT_SHIFT.bandHalf && TILT_SHIFT.focusMax < 1 - TILT_SHIFT.bandHalf);
});

test('?dof=0 disables the depth of field and every other value leaves it on', () => {
  for (const query of ['?dof=0', '?dof=OFF', '?dof=false', '?dof=No', '?dist=near&dof=0']) {
    assert.equal(parseDofEnabled(query), false, query);
  }
  for (const query of ['', '?dof=1', '?dof=', '?dof=true', '?dist=near']) {
    assert.equal(parseDofEnabled(query), true, query);
  }
  assert.ok(TILT_SHIFT.taps >= 16, 'the bokeh kernel has enough taps to read as a disc');
  assert.ok(TILT_SHIFT.goldenAngle > 2.39 && TILT_SHIFT.goldenAngle < 2.40);
});

// ---------------------------------------------------------------------------
// G1 · Per-event synthesized paper sound.
// ---------------------------------------------------------------------------
test('paper event pitch is seeded by position: same spot repeats, different spots differ', () => {
  for (const kind of Object.values(FOLD_EVENT_KINDS)) {
    const first = paperEventPitch(kind, 0.48, 0.12);
    assert.equal(paperEventPitch(kind, 0.48, 0.12), first, `${kind} must be reproducible`);
    assert.ok(first > 0.6 && first < 1.7, `${kind} pitch ratio ${first} stays in a musical range`);
    assert.notEqual(paperEventPitch(kind, 0.48, 0.13), first, `${kind} must change with z`);
    assert.notEqual(paperEventPitch(kind, 0.49, 0.12), first, `${kind} must change with x`);
  }
  // Different event kinds at the same spot are distinguishable too.
  const kinds = Object.values(FOLD_EVENT_KINDS);
  const pitches = new Set(kinds.map(kind => paperEventPitch(kind, 0.48, 0.12)));
  assert.equal(pitches.size, kinds.length);
  // Seeding is stable against tiny float noise in the caller.
  assert.equal(paperEventPitch('lock', 0.4800001, 0.12), paperEventPitch('lock', 0.48, 0.12));
});

test('one full unfold emits at least 3 distinguishable independent sound events', () => {
  const state = createD07State('?dist=far&wind=0');
  setClickTarget(state, ...NEAR_POS);
  const events = collectFoldEvents(state);
  const kinds = new Set(events.map(event => event.kind));
  assert.ok(kinds.size >= 3, `only ${kinds.size} distinct kinds: ${[...kinds]}`);
  assert.ok(kinds.has('rise') && kinds.has('lock') && kinds.has('settle'));
  // Independent: the three kinds land on three different frames, not one burst.
  const firstFrame = kind => events.find(event => event.kind === kind).frame;
  const riseFrame = firstFrame('rise');
  const lockFrame = firstFrame('lock');
  const settleFrame = firstFrame('settle');
  assert.ok(lockFrame > riseFrame, 'lock follows rise');
  assert.ok(settleFrame > lockFrame, 'settle follows lock');
  assert.ok(lockFrame - riseFrame >= 8, 'rise and lock are separated by real time');
  // Every emitted event carries the position that seeds its pitch.
  for (const event of events) {
    assert.ok(Number.isFinite(event.x) && Number.isFinite(event.z));
    assert.ok(FOLD_PIECE_IDS.includes(event.piece));
  }
  // The whole sequence is reproducible bit for bit.
  const again = createD07State('?dist=far&wind=0');
  setClickTarget(again, ...NEAR_POS);
  assert.deepEqual(collectFoldEvents(again), events);
});

test('the same approach from the same position yields identical pitches, a different position differs', () => {
  const run = (targetX, targetZ) => {
    const state = createD07State('?dist=far&wind=0');
    setClickTarget(state, targetX, targetZ);
    return collectFoldEvents(state).map(event => paperEventPitch(event.kind, event.x, event.z));
  };
  const first = run(...NEAR_POS);
  assert.ok(first.length >= 3);
  assert.deepEqual(run(...NEAR_POS), first, 'same position, same pitches');
  const elsewhere = run(0.9, -1.6);
  assert.ok(elsewhere.length >= 3);
  assert.notDeepEqual(elsewhere, first, 'different position, different pitches');
});

// ---------------------------------------------------------------------------
// G1 · Determinism and boundedness of the new channels.
// ---------------------------------------------------------------------------
test('fold pieces and the gust stay deterministic, bounded and dt-independent', () => {
  const reference = createD07State('?dist=far&wind=0');
  setClickTarget(reference, ...NEAR_POS);
  for (let frame = 0; frame < 900; frame++) stepState(reference, 1 / 60, 0);
  const coarse = createD07State('?dist=far&wind=0');
  setClickTarget(coarse, ...NEAR_POS);
  for (let frame = 0; frame < 450; frame++) stepState(coarse, 1 / 30, 0);
  assert.equal(coarse.pieces.wing.angle, reference.pieces.wing.angle);
  assert.equal(coarse.pieces.neck.angle, reference.pieces.neck.angle);
  // Reversals never throw a flap outside its physical range or leave it ringing.
  const wild = createD07State('?wind=0');
  for (let frame = 0; frame < 1200; frame++) {
    if (frame % 90 === 0) setClickTarget(wild, ...(frame % 180 === 0 ? NEAR_POS : START_POS));
    stepState(wild, [1 / 144, 1 / 60, 0.05, 1 / 240][frame % 4], 0);
    for (const id of FOLD_PIECE_IDS) {
      const piece = wild.pieces[id];
      assert.ok(Number.isFinite(piece.angle) && Number.isFinite(piece.velocity));
      assert.ok(piece.angle >= -1e-9 && piece.angle <= FOLD_TUNING.holdMax + 1e-9, `${id} angle ${piece.angle}`);
    }
  }
  for (let frame = 0; frame < 300; frame++) stepState(wild, 1 / 60, 0);
  for (const id of FOLD_PIECE_IDS) {
    assert.equal(wild.pieces[id].phase, 'settled');
    assert.equal(wild.pieces[id].angle, wild.pieces[id].latched ? 1 : 0);
  }
});

test('reduced motion snaps every flap and the auto gust never fires when disabled', () => {
  const state = createD07State('?reducedMotion=1&wind=0');
  setClickTarget(state, ...NEAR_POS);
  stepState(state, 1 / 60, 0);
  assert.equal(state.pieces.wing.angle, 1);
  assert.equal(state.pieces.neck.angle, 1);
  assert.equal(state.pieces.wing.phase, 'settled');
  setClickTarget(state, ...START_POS);
  stepState(state, 1 / 60, 0);
  assert.equal(state.pieces.wing.angle, 0);
  assert.equal(state.pieces.neck.angle, 0);
  assert.equal(state.wind.active, false);
  // With auto gusts enabled the wind still never disturbs a reduced-motion flap's snap.
  const windy = createD07State('?reducedMotion=1');
  for (let frame = 0; frame < 600; frame++) stepState(windy, 1 / 60, 0);
  assert.equal(windy.wind.active, false, 'a full 10s of frames with auto gusts disabled');
  assert.equal(windy.pieces.wing.angle, 0);
});

test('fold events fire in the authored order for one flap and carry the FOLD_EVENT bitmask', () => {
  const wing = createFoldPiece('small', 0);
  const fired = [];
  for (let frame = 0; frame < 400; frame++) {
    const mask = stepFoldPiece(wing, 1, FOLD_DT);
    if (mask) fired.push(mask);
  }
  const order = fired.flatMap(mask => Object.keys(FOLD_EVENT_KINDS)
    .map(Number).filter(bit => mask & bit).map(bit => FOLD_EVENT_KINDS[bit]));
  assert.deepEqual(order, ['rise', 'lock', 'settle']);
  const falling = createFoldPiece('small', 0);
  recordPiece(falling, 1, 1.4);
  const firedDown = [];
  for (let frame = 0; frame < 400; frame++) {
    const mask = stepFoldPiece(falling, 0, FOLD_DT);
    if (mask) firedDown.push(mask);
  }
  const downOrder = firedDown.flatMap(mask => Object.keys(FOLD_EVENT_KINDS)
    .map(Number).filter(bit => mask & bit).map(bit => FOLD_EVENT_KINDS[bit]));
  assert.deepEqual(downOrder, ['fall', 'slam', 'rebound1', 'rebound2', 'settle']);
  assert.equal(FOLD_EVENT.RISE, 1);
  assert.equal(FOLD_EVENT.REBOUND2, 64);
});

console.log(`\n${passed}/${passed + failed} tests PASS${failed ? `; ${failed} FAIL` : ' — 100% PASS'}`);
if (failed) process.exitCode = 1;