/**
 * D07《Saltmarsh 纸艺立体书》— deterministic, dependency-free simulation.
 * Positions use { x, z }; exported landmark coordinates use [x, z].
 * Angles are radians except fields explicitly named Deg and foldVelocity
 * (signed degrees/second). No clock, random source, DOM, or Node APIs are used.
 */

export const SHEET_W = 10.0;
export const SHEET_D = 6.4;
export const SHEET_HALF_X = SHEET_W / 2;
export const SHEET_HALF_Z = SHEET_D / 2;
export const WALK_LIMIT_X = 4.45;
export const WALK_LIMIT_Z = 2.65;
export const START_POS = Object.freeze([-3.6, 1.05]);
export const HERO_POS = Object.freeze([1.35, -0.58]);
export const NEAR_POS = Object.freeze([0.48, 0.12]);
export const FAR_DIST = 3.65;
export const NEAR_DIST = 1.20;
export const WALK_SPEED = 1.65;
export const STEP_DISTANCE = 0.48;
export const MAX_DT = 0.05;
export const ORBIT_AZ_MIN = -0.42;
export const ORBIT_AZ_MAX = 0.42;
export const ORBIT_EL_MIN = -0.18;
export const ORBIT_EL_MAX = 0.20;

const clamp = (value, min, max) => {
  const number = Number(value);
  return Number.isNaN(number) ? min : Math.min(max, Math.max(min, number));
};

export function smoothstep(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export function isPointOnPaper(x, z) {
  return Math.abs(x) <= SHEET_HALF_X && Math.abs(z) <= SHEET_HALF_Z;
}

export function clampToWalkable(x, z) {
  return {
    x: clamp(x, -WALK_LIMIT_X, WALK_LIMIT_X),
    z: clamp(z, -WALK_LIMIT_Z, WALK_LIMIT_Z),
  };
}

export function distanceToHeron(x, z) {
  return Math.hypot(x - HERO_POS[0], z - HERO_POS[1]);
}

export function desiredFoldNorm(dist) {
  return smoothstep((FAR_DIST - dist) / (FAR_DIST - NEAR_DIST));
}

export function computeHeronKinematics(foldNorm) {
  const fold = clamp(foldNorm, 0, 1);
  const baseDeg = 3 + 85 * fold;
  return {
    baseDeg,
    neckUnfurl: smoothstep((fold - 0.18) / 0.72),
    wingSpread: smoothstep((fold - 0.26) / 0.68),
    revealWarmth: smoothstep((fold - 0.12) / 0.55),
    concealed: baseDeg < 12,
    bloomed: baseDeg >= 80,
  };
}

// The centerline passes exactly through START_POS and ends at (0.25, 0.28).
function boardwalkZ(x) {
  return 0.28 + 0.77 * (0.25 - x) / 3.85
    - 0.022 * (x + 3.6) * (x - 0.25);
}

const BOARDWALK_PLANKS = Object.freeze(Array.from({ length: 16 }, (_, index) => {
  const x = -4.45 + 4.70 * index / 15;
  const slope = -0.77 / 3.85 - 0.022 * (2 * x + 3.35);
  return Object.freeze({
    id: `plank-${index + 1}`,
    x,
    z: boardwalkZ(x),
    width: 0.34, // local X, along the walking direction
    depth: 0.78, // local Z, across the boardwalk
    rotationY: -Math.atan(slope),
  });
}));

/** Fresh records allow renderer decoration without changing Foley hit tests. */
export function getBoardwalkPlanks() {
  return BOARDWALK_PLANKS.map(plank => ({ ...plank }));
}

export function isOnBoardwalk(x, z) {
  return BOARDWALK_PLANKS.some(plank => {
    const dx = x - plank.x;
    const dz = z - plank.z;
    const cos = Math.cos(plank.rotationY);
    const sin = Math.sin(plank.rotationY);
    const localX = cos * dx - sin * dz;
    const localZ = sin * dx + cos * dz;
    return Math.abs(localX) <= plank.width / 2
      && Math.abs(localZ) <= plank.depth / 2;
  });
}

export const REED_CLUSTERS = Object.freeze([
  { id: 'west-foreground', kind: 'foreground', x: -3.95, z: 2.22, height: 0.56 },
  { id: 'boardwalk-fringe', kind: 'foreground', x: -2.50, z: 2.38, height: 0.62 },
  { id: 'middle-foreground', kind: 'foreground', x: -0.90, z: 2.32, height: 0.54 },
  { id: 'east-foreground', kind: 'foreground', x: 1.10, z: 2.35, height: 0.64 },
  { id: 'channel-foreground', kind: 'foreground', x: 3.65, z: 2.15, height: 0.59 },
  { id: 'channel-bank', kind: 'shoreline', x: 3.70, z: 0.50, height: 0.72 },
  { id: 'tidal-bank', kind: 'shoreline', x: 3.85, z: -1.10, height: 0.66 },
  { id: 'hollow-west', kind: 'hollow', x: 0.15, z: -1.35, height: 0.48 },
  { id: 'hollow-back', kind: 'hollow', x: 1.45, z: -1.80, height: 0.52 },
  { id: 'hollow-east', kind: 'hollow', x: 2.75, z: -0.85, height: 0.50 },
  { id: 'lighthouse-fringe', kind: 'horizon', x: -4.05, z: -2.52, height: 0.38, restAngleDeg: 82 },
  { id: 'west-ridge', kind: 'horizon', x: -2.15, z: -2.45, height: 0.34, restAngleDeg: 78 },
  { id: 'middle-ridge', kind: 'horizon', x: 0.35, z: -2.50, height: 0.32, restAngleDeg: 86 },
  { id: 'east-ridge', kind: 'horizon', x: 3.80, z: -2.50, height: 0.36, restAngleDeg: 84 },
].map(cluster => Object.freeze(cluster)));

/** Horizon reeds stay poised; hollow reeds also respond to the heron's bloom. */
export function computeReedAngleDeg(cluster, playerX, playerZ, baseFoldNorm) {
  if (cluster.kind === 'horizon') return clamp(cluster.restAngleDeg, 78, 86);
  const distance = Math.hypot(playerX - cluster.x, playerZ - cluster.z);
  const proximity = smoothstep((2.45 - distance) / (2.45 - 0.65));
  const bloom = cluster.kind === 'hollow' ? clamp(baseFoldNorm, 0, 1) : 0;
  return 16 + 69 * Math.max(proximity, bloom);
}

// Camera convention: position offset = distance *
// [sin(azimuth) * cos(elevation), sin(elevation), cos(azimuth) * cos(elevation)].
export const CAMERA_VIEWS = Object.freeze({
  path: Object.freeze({
    viewIndex: 0,
    azimuth: -0.78,
    elevation: 0.75,
    distance: 11.6,
    lookTarget: Object.freeze([0.0, 0.25, -0.10]),
  }),
  shore: Object.freeze({
    viewIndex: 1,
    azimuth: 2.40,
    elevation: 0.38,
    distance: 10.8,
    lookTarget: Object.freeze([0.90, 0.32, -0.65]),
  }),
});

export function clampOrbit(orbitAz, orbitEl) {
  return {
    orbitAz: clamp(orbitAz, ORBIT_AZ_MIN, ORBIT_AZ_MAX),
    orbitEl: clamp(orbitEl, ORBIT_EL_MIN, ORBIT_EL_MAX),
  };
}

// ---------------------------------------------------------------------------
// Fold-piece spring machine
//
// Every hinged paper flap is a closed-form, dt-independent response: the plan
// is a pure function of (from, to, size class, time since the plan started), so
// 1/30s and 1/240s frames produce the same curve with no integration drift.
//
// Opening: RISE (monotonic, lands with velocity) -> overshoot -> decaying
// FLUTTER (2.5 cycles) -> MICRO-FLUTTER (2 tiny cycles) -> settle.
// Closing: soft accelerating FALL -> page SLAM -> 2 rebounds -> settle.
// ---------------------------------------------------------------------------
export const FOLD_CLASS_SCALE = Object.freeze({ large: 0.88, small: 1.14 });

export const FOLD_TUNING = Object.freeze({
  riseSec: 0.25,
  baseFlutterHz: 5.5,
  overshoot: 0.16,
  flutterDecayPerSec: 2.2,
  flutterCycles: 2.5,
  flutterFadeCycles: 0.75,
  microFlutterHz: 11,
  microFlutterCycles: 2,
  microFlutterAmp: 0.008,
  fallSec: 0.32,
  reboundHz: 3.6,
  rebound1: 0.026,
  rebound2: 0.012,
  nestedLagSec: 0.075,
  latchUp: 0.30,
  latchDown: 0.22,
  holdMax: 1.25,
  holdNudge: 0.05,
});

export const FOLD_EVENT = Object.freeze({
  RISE: 1, LOCK: 2, SETTLE: 4, FALL: 8, SLAM: 16, REBOUND1: 32, REBOUND2: 64,
});

export const FOLD_EVENT_KINDS = Object.freeze({
  1: 'rise', 2: 'lock', 4: 'settle', 8: 'fall', 16: 'slam', 32: 'rebound1', 64: 'rebound2',
});

export const FOLD_PIECE_IDS = Object.freeze(['wing', 'neck']);

// The rise curve is a(u) = (3-k)u^2 + (k-2)u^3 with a(0)=0, a'(0)=0, a(1)=1 and
// a'(1)=k. k is the flutter's initial slope, so the two phases join with one
// continuous velocity. k is class-invariant because flutterHz * riseSec is.
const RISE_K = FOLD_TUNING.overshoot * 2 * Math.PI * FOLD_TUNING.baseFlutterHz * FOLD_TUNING.riseSec;
const RISE_Q = 3 - RISE_K;
const RISE_R = RISE_K - 2;

export function createFoldPiece(size = 'small', lagSec = 0) {
  return {
    size,
    scale: FOLD_CLASS_SCALE[size] ?? 1,
    lagSec,
    lagApplied: 0,
    angle: 0,
    velocity: 0,
    from: 0,
    to: 0,
    span: 0,
    planTarget: 0,
    phase: 'settled',
    clock: 0,
    duration: 0,
    latched: false,
    held: false,
    replan: false,
    fired: 0,
    marks: [],
  };
}

function planFoldPiece(piece, target, lag) {
  const scale = piece.scale;
  piece.to = target;
  piece.span = Math.abs(target - piece.from);
  piece.planTarget = target;
  piece.lagApplied = lag;
  piece.clock = 0;
  piece.replan = false;
  piece.fired = 0;
  if (piece.span < 1e-9) {
    piece.phase = 'settled';
    piece.angle = target;
    piece.velocity = 0;
    piece.duration = 0;
    piece.marks = [];
    return;
  }
  const marks = [];
  if (target > piece.from) {
    const rise = FOLD_TUNING.riseSec / scale;
    const flutterEnd = FOLD_TUNING.flutterCycles / (FOLD_TUNING.baseFlutterHz * scale);
    const microEnd = FOLD_TUNING.microFlutterCycles / (FOLD_TUNING.microFlutterHz * scale);
    piece.phase = 'rise';
    piece.duration = lag + rise + flutterEnd + microEnd;
    marks.push([lag, FOLD_EVENT.RISE], [lag + rise, FOLD_EVENT.LOCK]);
  } else {
    const fall = FOLD_TUNING.fallSec / scale;
    const half = 0.5 / (FOLD_TUNING.reboundHz * scale);
    piece.phase = 'fall';
    piece.duration = lag + fall + 2 * half;
    marks.push([lag, FOLD_EVENT.FALL], [lag + fall, FOLD_EVENT.SLAM],
      [lag + fall + half / 2, FOLD_EVENT.REBOUND1],
      [lag + fall + half * 1.5, FOLD_EVENT.REBOUND2]);
  }
  marks.push([piece.duration, FOLD_EVENT.SETTLE]);
  piece.marks = marks;
}

function foldPlanAngle(piece, t) {
  if (t <= 0) return piece.from;
  const scale = piece.scale;
  const delta = piece.to - piece.from;
  if (piece.phase === 'fall') {
    const fall = FOLD_TUNING.fallSec / scale;
    const half = 0.5 / (FOLD_TUNING.reboundHz * scale);
    if (t <= fall) {
      const u = t / fall;
      return piece.from + delta * (0.4 * u + 0.6 * u * u);
    }
    let tau = t - fall;
    if (tau < half) return piece.to + piece.span * FOLD_TUNING.rebound1 * Math.sin(Math.PI * tau / half);
    tau -= half;
    if (tau < half) return piece.to + piece.span * FOLD_TUNING.rebound2 * Math.sin(Math.PI * tau / half);
    return piece.to;
  }
  const rise = FOLD_TUNING.riseSec / scale;
  const flutterHz = FOLD_TUNING.baseFlutterHz * scale;
  if (t <= rise) {
    const u = t / rise;
    return piece.from + delta * (RISE_Q * u * u + RISE_R * u * u * u);
  }
  let tau = t - rise;
  const flutterEnd = FOLD_TUNING.flutterCycles / flutterHz;
  if (tau < flutterEnd) {
    const fadeStart = (FOLD_TUNING.flutterCycles - FOLD_TUNING.flutterFadeCycles) / flutterHz;
    const envelope = Math.exp(-FOLD_TUNING.flutterDecayPerSec * tau)
      * (1 - smoothstep((tau - fadeStart) / (flutterEnd - fadeStart)));
    return piece.to + delta * FOLD_TUNING.overshoot * envelope * Math.sin(2 * Math.PI * flutterHz * tau);
  }
  tau -= flutterEnd;
  const microHz = FOLD_TUNING.microFlutterHz * scale;
  const microEnd = FOLD_TUNING.microFlutterCycles / microHz;
  if (tau < microEnd) {
    const window = 1 - (tau / microEnd) ** 3;
    return piece.to + delta * FOLD_TUNING.microFlutterAmp * window * Math.sin(2 * Math.PI * microHz * tau);
  }
  return piece.to;
}

/** Advance one flap. Returns a bitmask of FOLD_EVENT flags crossed this step. */
export function stepFoldPiece(piece, target, dt) {
  if (!(dt > 0)) return 0;
  if (piece.held) {
    piece.velocity = 0;
    return 0;
  }
  if (piece.replan || target !== piece.planTarget) {
    const atRest = piece.phase === 'settled';
    piece.from = piece.angle;
    planFoldPiece(piece, target, atRest ? piece.lagSec : 0);
  }
  if (piece.phase === 'settled') {
    piece.velocity = 0;
    return 0;
  }
  piece.clock = Math.min(piece.clock + dt, piece.duration);
  const next = foldPlanAngle(piece, piece.clock - piece.lagApplied);
  piece.velocity = (next - piece.angle) / dt;
  piece.angle = next;
  let fired = 0;
  for (const [at, bit] of piece.marks) {
    if (!(piece.fired & bit) && piece.clock >= at) fired |= bit;
  }
  piece.fired |= fired;
  if (piece.clock >= piece.duration) {
    piece.phase = 'settled';
    piece.velocity = 0;
  }
  return fired;
}

export function grabFoldPiece(piece, angle) {
  piece.held = true;
  piece.phase = 'held';
  piece.velocity = 0;
  piece.replan = false;
  if (Number.isFinite(angle)) piece.angle = clamp(angle, 0, FOLD_TUNING.holdMax);
  return piece.angle;
}

export function setFoldHoldAngle(piece, angle) {
  if (!piece.held) return piece.angle;
  piece.angle = clamp(angle, 0, FOLD_TUNING.holdMax);
  piece.velocity = 0;
  return piece.angle;
}

export function releaseFoldPiece(piece) {
  if (!piece.held) return false;
  piece.held = false;
  piece.replan = true;
  return true;
}

function snapFoldPiece(piece, target) {
  piece.held = false;
  piece.replan = false;
  piece.fired = 0;
  piece.angle = target;
  piece.planTarget = target;
  piece.from = target;
  piece.to = target;
  piece.span = 0;
  piece.clock = 0;
  piece.duration = 0;
  piece.phase = 'settled';
  piece.velocity = 0;
  piece.marks = [];
}

// ---------------------------------------------------------------------------
// Wind: one readable gust front travelling left -> right across the sheet.
// ---------------------------------------------------------------------------
export const WIND = Object.freeze({
  speed: 5.2,
  originX: -5.8,
  endX: 5.8,
  gustWidth: 1.55,
  frontWarp: 0.35,
  reedSwingDeg: 27,
  wingSwingDeg: 6.5,
  autoFirstSec: 3.2,
  autoEverySec: 11.5,
});

const windWarp = z => WIND.frontWarp * Math.sin(z * 1.1 + 0.4);

export function createWind(auto = true) {
  return { active: false, clock: 0, auto: Boolean(auto), autoIn: WIND.autoFirstSec };
}

export function triggerWind(wind) {
  if (wind.active) return false;
  wind.active = true;
  wind.clock = 0;
  wind.autoIn = WIND.autoEverySec;
  return true;
}

export function windFrontX(wind) {
  return wind.active ? WIND.originX + WIND.speed * wind.clock : null;
}

export function windSweepSec() {
  return (WIND.endX - WIND.originX) / WIND.speed;
}

/** 0..1 gust strength at a sheet position; peaks when the front passes x. */
export function gustAt(wind, x, z) {
  if (!wind.active) return 0;
  const front = WIND.originX + WIND.speed * wind.clock + windWarp(z);
  const d = (x - front) / WIND.gustWidth;
  return Math.exp(-d * d);
}

export function computeReedWindSwingDeg(wind, cluster) {
  return WIND.reedSwingDeg * gustAt(wind, cluster.x, cluster.z);
}

export function computeWingWindSwingDeg(wind) {
  return WIND.wingSwingDeg * gustAt(wind, HERO_POS[0], HERO_POS[1]);
}

/** Advance the gust clock by dt and report the front x before and after the step. */
export function advanceWind(wind, dt) {
  if (!wind.active || !(dt > 0)) return { before: null, after: null };
  const before = WIND.originX + WIND.speed * wind.clock;
  wind.clock += dt;
  const after = WIND.originX + WIND.speed * wind.clock;
  if (after >= WIND.endX + WIND.gustWidth * 2.5) wind.active = false;
  return { before, after };
}

/** Seconds after the gust starts at which a sheet position feels its peak. */
export function windPeakTimeSec(x, z) {
  return (x - windWarp(z) - WIND.originX) / WIND.speed;
}

// ---------------------------------------------------------------------------
// Tilt-shift depth of field: a horizontal focal band, zero blur inside it.
// ---------------------------------------------------------------------------
export const TILT_SHIFT = Object.freeze({
  bandHalf: 0.085,
  // Screen-height units below which a flap is still inside the band; keeps the
  // shader's in-band early-out from tripping over float noise at the boundary.
  bandEpsilon: 1e-9,
  falloff: 0.40,
  maxRadius: 0.0165,
  taps: 32,
  goldenAngle: 2.399963229728653,
  focusMin: 0.30,
  focusMax: 0.70,
});

export function parseDofEnabled(querySearch = '') {
  const value = (new URLSearchParams(querySearch).get('dof') ?? '').trim().toLowerCase();
  return !(value === '0' || value === 'false' || value === 'off' || value === 'no');
}

export function clampFocusY(y) {
  return clamp(y, TILT_SHIFT.focusMin, TILT_SHIFT.focusMax);
}

/** Blur radius in screen-height units; exactly 0 inside the focal band. */
export function computeTiltShiftRadius(yNorm, focusY) {
  const distance = Math.abs(yNorm - focusY) - TILT_SHIFT.bandHalf;
  if (distance <= TILT_SHIFT.bandEpsilon) return 0;
  return TILT_SHIFT.maxRadius * Math.pow(Math.min(1, distance / TILT_SHIFT.falloff), 1.35);
}

// ---------------------------------------------------------------------------
// Position-seeded paper pitch: the same spot always sounds the same.
// ---------------------------------------------------------------------------
export function paperEventPitch(kind, x, z) {
  let hash = 2166136261;
  for (const character of String(kind)) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  const qx = Math.round((Number(x) || 0) * 1000);
  const qz = Math.round((Number(z) || 0) * 1000);
  hash = (Math.imul(qx, 374761393) + Math.imul(qz, 668265263) + hash) | 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  hash ^= hash >>> 16;
  const unit = (hash >>> 0) / 4294967296;
  return Math.pow(2, ((unit * 2 - 1) * 700) / 1200);
}

/** Call from orbit input to clamp offsets and cancel an ongoing recenter. */
export function setOrbitOffset(state, orbitAz, orbitEl) {
  Object.assign(state, clampOrbit(orbitAz, orbitEl));
  state.orbitResetting = false;
}

const startDistance = distanceToHeron(...START_POS);
const queryRayX = (START_POS[0] - HERO_POS[0]) / startDistance;
const queryRayZ = (START_POS[1] - HERO_POS[1]) / startDistance;
// Clamp distance along the ray, preserving its direction at the walk boundary.
export const MAX_QUERY_DISTANCE = Math.min(
  (-WALK_LIMIT_X - HERO_POS[0]) / queryRayX,
  (WALK_LIMIT_Z - HERO_POS[1]) / queryRayZ,
);

export function createD07State(querySearch = '', systemReducedMotion = false) {
  const params = new URLSearchParams(querySearch);
  const dist = (params.get('dist') ?? '').trim().toLowerCase();
  let position = START_POS;
  if (dist === 'near') {
    position = NEAR_POS;
  } else if (dist !== 'far' && dist !== '' && Number.isFinite(Number(dist))) {
    const distance = clamp(Number(dist), 0, MAX_QUERY_DISTANCE);
    position = [HERO_POS[0] + queryRayX * distance, HERO_POS[1] + queryRayZ * distance];
  } else if (dist !== 'far' && params.get('pose') === 'near') {
    position = NEAR_POS;
  }
  const player = clampToWalkable(...position);
  const foldNorm = desiredFoldNorm(distanceToHeron(player.x, player.z));
  const viewTarget = params.get('view') === 'shore' ? 1 : 0;
  const motionParam = (params.get('reducedMotion') ?? '').trim().toLowerCase();
  const reducedMotion = Boolean(systemReducedMotion) || motionParam === '1' || motionParam === 'true';
  const pieces = {
    wing: createFoldPiece('small', 0),
    neck: createFoldPiece('large', FOLD_TUNING.nestedLagSec),
  };
  for (const id of FOLD_PIECE_IDS) {
    const piece = pieces[id];
    piece.latched = foldNorm >= FOLD_TUNING.latchUp;
    snapFoldPiece(piece, piece.latched ? 1 : 0);
  }
  return {
    player,
    target: null,
    keys: new Set(),
    reducedMotion,
    foldNorm,
    foldVelocity: 0,
    viewTarget,
    viewBlend: viewTarget,
    orbitAz: 0,
    orbitEl: 0,
    orbitResetting: false,
    pieces,
    foldHold: null,
    foldEvents: [],
    // Ambient gusts are motion; reduced-motion users only ever get the one they ask for.
    wind: createWind(params.get('wind') !== '0' && !reducedMotion),
    // Internal simulation memory is per-state; no shared mutable state.
    _foldRate: 0,
    _walkedSinceStep: 0,
    _bloomArmed: computeHeronKinematics(foldNorm).baseDeg < 40,
    _bloomPending: false,
  };
}

function updateFoldLatches(state) {
  const fold = state.foldNorm;
  for (const id of FOLD_PIECE_IDS) {
    const piece = state.pieces[id];
    if (!piece.latched && fold >= FOLD_TUNING.latchUp) piece.latched = true;
    else if (piece.latched && fold <= FOLD_TUNING.latchDown) piece.latched = false;
  }
}

function pushFoldEvents(state, piece, fired) {
  // The pitch seed is where the traveler is heading, so the same click always sounds the same
  // even though the flap fires on whichever frame the hinge crosses its latch.
  const seed = state.target ?? state.player;
  for (const bit of Object.keys(FOLD_EVENT_KINDS)) {
    if (fired & Number(bit)) {
      state.foldEvents.push({
        piece,
        kind: FOLD_EVENT_KINDS[bit],
        x: seed.x,
        z: seed.z,
      });
    }
  }
}

function stepWind(state, dt) {
  const wind = state.wind;
  if (!wind.active) {
    if (!wind.auto) return;
    wind.autoIn -= dt;
    if (wind.autoIn > 0) return;
    triggerWind(wind);
    state.foldEvents.push({ piece: 'wind', kind: 'gust', x: 0, z: 0 });
    return;
  }
  const { before, after } = advanceWind(wind, dt);
  for (const cluster of REED_CLUSTERS) {
    if (cluster.kind === 'horizon') continue;
    const warp = windWarp(cluster.z);
    if (before + warp < cluster.x && after + warp >= cluster.x) {
      state.foldEvents.push({ piece: 'reed', kind: 'reed', x: cluster.x, z: cluster.z });
    }
  }
}

// ---------------------------------------------------------------------------
// Hand-held folds: drag parks a flap at any angle, release lets the spring take over.
// ---------------------------------------------------------------------------
export function grabFold(state, pieceId = 'wing', angle) {
  const piece = state.pieces[pieceId];
  if (!piece) return null;
  state.foldHold = pieceId;
  return grabFoldPiece(piece, angle === undefined ? piece.angle : angle);
}

export function setFoldHold(state, angle) {
  if (!state.foldHold) return null;
  return setFoldHoldAngle(state.pieces[state.foldHold], angle);
}

export function nudgeFoldHold(state, steps) {
  if (!state.foldHold) return null;
  const piece = state.pieces[state.foldHold];
  return setFoldHoldAngle(piece, piece.angle + steps * FOLD_TUNING.holdNudge);
}

export function releaseFold(state) {
  if (!state.foldHold) return false;
  const piece = state.pieces[state.foldHold];
  state.foldHold = null;
  return releaseFoldPiece(piece);
}

export function toggleFoldHold(state, pieceId = 'wing') {
  if (state.foldHold) {
    releaseFold(state);
    return { held: false, angle: state.pieces[pieceId].angle };
  }
  return { held: true, angle: grabFold(state, pieceId) };
}

function updateFold(state, nextFold) {
  const previousAngle = 3 + 85 * state.foldNorm;
  const nextAngle = 3 + 85 * nextFold;
  if (nextAngle < 40) state._bloomArmed = true;
  if (state._bloomArmed && previousAngle < 80 && nextAngle >= 80) {
    state._bloomArmed = false;
    state._bloomPending = true;
  }
  state.foldNorm = nextFold;
}

function snapFold(state) {
  updateFold(state, desiredFoldNorm(distanceToHeron(state.player.x, state.player.z)));
  state._foldRate = 0;
  state.foldVelocity = 0;
}

export function setClickTarget(state, worldX, worldZ) {
  // Check the full paper sheet before clamping: an off-sheet raycast is a no-op.
  if (!isPointOnPaper(worldX, worldZ)) return { accepted: false, offPaper: true };
  state.target = clampToWalkable(worldX, worldZ);
  if (state.reducedMotion) {
    state.player = { ...state.target };
    state.target = null;
    state._walkedSinceStep = 0;
    snapFold(state);
  }
  return { accepted: true, offPaper: false };
}

export function walkToggle(state) {
  const destination = distanceToHeron(state.player.x, state.player.z) > 1.5
    ? NEAR_POS : START_POS;
  return setClickTarget(state, ...destination);
}

export function toggleView(state) {
  state.viewTarget = state.viewTarget === 0 ? 1 : 0;
  state.orbitResetting = true;
  if (state.reducedMotion) {
    state.viewBlend = state.viewTarget;
    state.orbitAz = 0;
    state.orbitEl = 0;
    state.orbitResetting = false;
  }
  return state.viewTarget;
}

const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright']);
const normalizeKey = key => typeof key === 'string' ? key.toLowerCase() : '';

export function handleKeyDown(state, key, {
  isStageFocused = false, repeat = false, ctrlKey = false, metaKey = false, altKey = false,
} = {}) {
  // No state mutations of any kind before the focus/modifier guard.
  if (!isStageFocused || ctrlKey || metaKey || altKey) return { handled: false };
  const normalized = normalizeKey(key);
  if (normalized === 'v' && !repeat) {
    toggleView(state);
    return { handled: true, action: 'toggleView' };
  }
  if (normalized === 'f' && !repeat) {
    toggleFoldHold(state, 'wing');
    return { handled: true, action: 'toggleFoldHold' };
  }
  if (normalized === 'g' && !repeat) {
    const started = triggerWind(state.wind);
    return { handled: true, action: 'triggerWind', started };
  }
  if (state.foldHold && (normalized === '[' || normalized === ']')) {
    nudgeFoldHold(state, normalized === ']' ? 1 : -1);
    return { handled: true, action: 'nudgeFoldHold' };
  }
  if (MOVE_KEYS.has(normalized)) {
    state.keys.add(normalized);
    state.target = null;
    return { handled: true, action: 'move' };
  }
  return { handled: false };
}

export function handleKeyUp(state, key) {
  return { handled: state.keys.delete(normalizeKey(key)) };
}

/** Wire to BOTH stage blur and window blur. Existing click walking is separate. */
export function clearKeys(state) {
  state.keys.clear();
}

function keyboardDirection(keys, cameraAzimuth) {
  const forward = Number(keys.has('w') || keys.has('arrowup'))
    - Number(keys.has('s') || keys.has('arrowdown'));
  const right = Number(keys.has('d') || keys.has('arrowright'))
    - Number(keys.has('a') || keys.has('arrowleft'));
  const length = Math.hypot(forward, right);
  if (length === 0) return null;
  const sin = Math.sin(cameraAzimuth);
  const cos = Math.cos(cameraAzimuth);
  return {
    x: (right * cos - forward * sin) / length,
    z: (-forward * cos - right * sin) / length,
  };
}

function dampTo(current, target, rate, dt) {
  const next = target + (current - target) * Math.exp(-rate * dt);
  return Math.abs(next - target) < 1e-6 ? target : next;
}

/**
 * Advance at most 50ms. Callers supply elapsed seconds and camera azimuth.
 * Returns one-shot Foley/chime events; foldVelocity is signed degrees/second.
 * Reduced-motion teleports produce a queued chime, but no animated crease Foley
 * or synthetic footsteps. Initial URL poses never emit an initial bloom chime.
 */
export function stepState(state, dt, cameraAzimuth = CAMERA_VIEWS.path.azimuth) {
  const delta = Number.isFinite(dt) ? clamp(dt, 0, MAX_DT) : 0;
  const azimuth = Number.isFinite(cameraAzimuth) ? cameraAzimuth : 0;
  let stepEvent = null;
  state.foldVelocity = 0;

  if (delta > 0) {
    const beforeX = state.player.x;
    const beforeZ = state.player.z;
    const direction = keyboardDirection(state.keys, azimuth);
    let nextX = beforeX;
    let nextZ = beforeZ;
    if (state.keys.size > 0) {
      // Opposing keys cancel movement and still take precedence over a click.
      state.target = null;
      if (direction) {
        nextX += direction.x * WALK_SPEED * delta;
        nextZ += direction.z * WALK_SPEED * delta;
      }
    } else if (state.target) {
      if (state.reducedMotion) {
        state.player = { ...state.target };
        state.target = null;
        state._walkedSinceStep = 0;
        nextX = state.player.x;
        nextZ = state.player.z;
      } else {
        const dx = state.target.x - beforeX;
        const dz = state.target.z - beforeZ;
        const distance = Math.hypot(dx, dz);
        const travel = WALK_SPEED * delta;
        if (distance <= travel) {
          nextX = state.target.x;
          nextZ = state.target.z;
          state.target = null;
        } else {
          nextX += dx / distance * travel;
          nextZ += dz / distance * travel;
        }
      }
    }
    state.player = clampToWalkable(nextX, nextZ);
    // Accepted reduced-motion clicks snap in setClickTarget, outside this walk.
    const walked = state.reducedMotion && !direction ? 0
      : Math.hypot(state.player.x - beforeX, state.player.z - beforeZ);
    state._walkedSinceStep += walked;
    if (walked > 0 && state._walkedSinceStep >= STEP_DISTANCE) {
      state._walkedSinceStep %= STEP_DISTANCE;
      stepEvent = { onBoardwalk: isOnBoardwalk(state.player.x, state.player.z) };
    }

    if (state.reducedMotion) {
      snapFold(state);
    } else {
      // Exact critically damped spring integration for a constant target over dt.
      // This remains stable when frame durations vary, without Euler overshoot.
      const desired = desiredFoldNorm(distanceToHeron(state.player.x, state.player.z));
      const previous = state.foldNorm;
      const omega = 12;
      const error = previous - desired;
      const coefficient = state._foldRate + omega * error;
      const decay = Math.exp(-omega * delta);
      let next = clamp(desired + (error + coefficient * delta) * decay, 0, 1);
      state._foldRate = (state._foldRate - omega * coefficient * delta) * decay;
      if ((next === 0 && state._foldRate < 0) || (next === 1 && state._foldRate > 0)) {
        state._foldRate = 0;
      }
      if (Math.abs(next - desired) < 1e-6 && Math.abs(state._foldRate) < 1e-5) {
        next = desired;
        state._foldRate = 0;
      }
      updateFold(state, next);
      state.foldVelocity = 85 * (next - previous) / delta;
    }

    state.viewBlend = state.reducedMotion ? state.viewTarget
      : dampTo(state.viewBlend, state.viewTarget, 7, delta);
    if (state.orbitResetting) {
      state.orbitAz = state.reducedMotion ? 0 : dampTo(state.orbitAz, 0, 8, delta);
      state.orbitEl = state.reducedMotion ? 0 : dampTo(state.orbitEl, 0, 8, delta);
      if (state.orbitAz === 0 && state.orbitEl === 0) state.orbitResetting = false;
    }

    // Nested flaps latch off the base hinge, then run their own spring machine.
    state.foldEvents.length = 0;
    updateFoldLatches(state);
    for (const id of FOLD_PIECE_IDS) {
      const piece = state.pieces[id];
      const target = piece.latched ? 1 : 0;
      if (state.reducedMotion && !piece.held) {
        snapFoldPiece(piece, target);
        continue;
      }
      const fired = stepFoldPiece(piece, target, delta);
      if (fired) pushFoldEvents(state, id, fired);
    }
    stepWind(state, delta);
  }
  Object.assign(state, clampOrbit(state.orbitAz, state.orbitEl));
  const bloomTriggered = state._bloomPending;
  state._bloomPending = false;
  return { stepEvent, bloomTriggered, foldVelocity: state.foldVelocity };
}
