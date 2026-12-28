/**
 * D03《穿谷巡检》FEEL table.
 *
 * Weight is decided here alone: the flight names an event, this table decides what the
 * player feels and hears. Every event produces exactly one sound cue and exactly one
 * shake pulse, so the three counts can never drift apart.
 *
 * Pure functions and plain data only — asserted by test-d03.mjs in Node.
 */
import { STAGE_HEIGHT, FOCAL_HEIGHT_FACTOR } from "./flight-sim.mjs";

/** Real vertical field of view of the pinhole chase camera, derived from its focal length. */
export const BASE_FOV_DEG = (2 * Math.atan(STAGE_HEIGHT / 2 / (STAGE_HEIGHT * FOCAL_HEIGHT_FACTOR)) * 180) / Math.PI;

/** Envelope shared by the FOV and bloom impact channels: attack then decay, both monotonic. */
export const IMPACT_ATTACK_SEC = 0.08;
export const IMPACT_DECAY_SEC = 0.42;

/** A gate pass closer to the rim cuts harder; a dead-centre pass is the floor, never zero. */
const GRAZE_FOV_BASE_DEG = 3.2;
const GRAZE_FOV_SPAN_DEG = 3.0;

export const FEEL = Object.freeze({
  gate_pass: Object.freeze({
    trauma: 0.14, hitStopMs: 42, squash: 1.13,
    fovKickDeg: GRAZE_FOV_BASE_DEG, fovGrazeSpanDeg: GRAZE_FOV_SPAN_DEG,
    bloomKick: 0.45, bloomGrazeSpan: 0.35,
    cue: "playGatePass",
  }),
  course_complete: Object.freeze({
    trauma: 0.24, hitStopMs: 64, squash: 1.16,
    fovKickDeg: 5.2, fovGrazeSpanDeg: 0,
    bloomKick: 0.9, bloomGrazeSpan: 0,
    cue: "playGatePass",
  }),
  gate_miss: Object.freeze({
    trauma: 0.32, hitStopMs: 0, squash: 0.94,
    fovKickDeg: -2.4, fovGrazeSpanDeg: 0,
    bloomKick: 0, bloomGrazeSpan: 0,
    cue: "playGateMiss",
  }),
  recovery: Object.freeze({
    trauma: 0.12, hitStopMs: 0, squash: 1.04,
    fovKickDeg: 1.6, fovGrazeSpanDeg: 0,
    bloomKick: 0.2, bloomGrazeSpan: 0,
    cue: "playRecoveryWhoosh",
  }),
});

export const FEEL_EVENT_TYPES = Object.freeze(Object.keys(FEEL));

/** Every entry must carry a non-zero trauma and a cue name; the audit depends on both. */
for (const [type, entry] of Object.entries(FEEL)) {
  if (!(entry.trauma > 0)) throw new Error(`FEEL.${type} needs a non-zero trauma`);
  if (typeof entry.cue !== "string" || !entry.cue) throw new Error(`FEEL.${type} needs a cue name`);
}

/**
 * Resolve an event into the full directive. `accuracy` (1 = dead centre) scales only the
 * graze spans, so a clean pass still clears the acceptance floor.
 */
export function resolveFeel(event) {
  const entry = FEEL[event?.type];
  if (!entry) return null;
  const graze = 1 - Math.min(1, Math.max(0, Number(event.accuracy) || 0));
  return Object.freeze({
    type: event.type,
    trauma: entry.trauma,
    hitStopMs: entry.hitStopMs,
    squash: entry.squash,
    fovKickDeg: entry.fovKickDeg + entry.fovGrazeSpanDeg * graze,
    bloomKick: entry.bloomKick + entry.bloomGrazeSpan * graze,
    cue: entry.cue,
  });
}

/** Widening the field of view shrinks the projected image; narrowing it magnifies. */
export function fovToScale(kickDeg, baseFovDeg = BASE_FOV_DEG) {
  const half = (baseFovDeg / 2) * (Math.PI / 180);
  const kicked = ((baseFovDeg + kickDeg) / 2) * (Math.PI / 180);
  return Math.tan(half) / Math.tan(kicked);
}

export function createImpactChannel() {
  return { peak: 0, elapsed: Infinity };
}

export function triggerImpact(channel, peak) {
  if (!peak) return channel;
  // Gate events are far enough apart that envelopes never overlap; taking the stronger
  // peak keeps a re-trigger from introducing a discontinuity.
  if (channel.elapsed === Infinity || Math.abs(peak) >= Math.abs(channel.peak)) {
    channel.peak = peak;
    channel.elapsed = 0;
  }
  return channel;
}

export function resetImpact(channel) {
  channel.peak = 0;
  channel.elapsed = Infinity;
  return channel;
}

/** Monotonic rise over IMPACT_ATTACK_SEC, monotonic fall over IMPACT_DECAY_SEC, then exactly 0. */
export function stepImpact(channel, dt) {
  if (channel.elapsed === Infinity) return 0;
  channel.elapsed += dt;
  const { peak, elapsed } = channel;
  if (elapsed >= IMPACT_ATTACK_SEC + IMPACT_DECAY_SEC) {
    resetImpact(channel);
    return 0;
  }
  if (elapsed < IMPACT_ATTACK_SEC) {
    const t = elapsed / IMPACT_ATTACK_SEC;
    return peak * (1 - (1 - t) ** 3);
  }
  const t = (elapsed - IMPACT_ATTACK_SEC) / IMPACT_DECAY_SEC;
  return peak * (1 - t * t * (3 - 2 * t));
}

/**
 * Music regions. This module decides WHICH region applies; the soundscape owns what each
 * region sounds like. The retry region is specified to sit below the wind ambience's
 * lowest band-pass cutoff (320 Hz) so the two never compete for the same frequency band.
 */
export const MUSIC_REGION_NAMES = Object.freeze(["standby", "cruise", "approach", "retry"]);
export const APPROACH_DISTANCE = 12;
export const REGION_CROSSFADE_SEC = 0.45;

export function resolveMusicRegion(phase, distanceToGate = Infinity) {
  if (phase === "retry") return "retry";
  if (phase === "flying") return distanceToGate <= APPROACH_DISTANCE ? "approach" : "cruise";
  return "standby";
}

/**
 * Dispatcher: one event in, one directive out, and the three audit counters advance
 * together in exactly one place.
 */
export function createFeelDirector() {
  const audit = { events: 0, cues: 0, shakes: 0 };
  return {
    audit,
    dispatch(event) {
      const directive = resolveFeel(event);
      if (!directive) return null;
      audit.events += 1;
      audit.cues += 1;
      audit.shakes += 1;
      return directive;
    },
    reset() {
      audit.events = 0;
      audit.cues = 0;
      audit.shakes = 0;
    },
  };
}
