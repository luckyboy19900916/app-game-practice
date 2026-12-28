/**
 * X28 Mastercraft — D12《原初点云匣 · 岬角石冢》 Bespoke Web Audio Soundscape
 * Palette: C# minor glass (C#3..G#5)
 * Concept: the scene is 16,300 discrete light grains, so the music is a cold glass drone
 *          plus a sparse stereo cloud of tiny pitched grains — the audible splat field.
 *  - Far-below sea wash + cold night air on the ambience bus, coupled to camera distance
 *  - C# minor glass drone on the music bus
 *  - Sparse grain shimmer scheduled ahead on the audio clock (zero timers)
 *  - Render-mode tick with a distinct pixel / smooth timbre
 */

import { clamp, createSeededRng, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd12-cairn-splat',
  title: 'D12 Primordial Splat Box — Coastal Cairn',
  key: 'C# minor glass',
  scaleMidi: Object.freeze([61, 64, 66, 68, 71, 73, 76, 80]), // C#4, E4, F#4, G#4, B4, C#5, E5, G#5
  noiseSeed: 121013,
  reverbSeed: 121049,
  viewProfile: Object.freeze({
    nearDistance: 2.2,
    farDistance: 14,
    washHzNear: 840,
    washHzFar: 320,
  }),
});

const GRAIN_HORIZON_SEC = 3.0;

function createPanner(ctx, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(clamp(pan, -0.85, 0.85), ctx.currentTime);
    return p;
  }
  return ctx.createGain();
}

/**
 * Pure deterministic mapping from camera distance to the sea-wash acoustic state.
 * Zooming in brings the water up: louder, brighter, closer.
 */
export function computeViewAcoustics(distance = 8) {
  const vp = SOUNDSCAPE_SPEC.viewProfile;
  const d = clamp(Number(distance) || vp.farDistance, vp.nearDistance, vp.farDistance);
  const closeness = 1 - (d - vp.nearDistance) / (vp.farDistance - vp.nearDistance);
  return {
    closeness,
    washHz: vp.washHzFar + closeness * (vp.washHzNear - vp.washHzFar),
    washGain: 0.1 + closeness * 0.16,
    airGain: 0.018 + closeness * 0.03,
  };
}

export function createCairnSplatSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);

  let running = false;
  let disposed = false;
  let still = false;
  let viewDistance = 8;
  let grainCursor = 0;
  let lastTickTime = -Infinity;
  let unsubUnlock = null;
  let nodes = null;

  function applyView(rampSec = 0.18) {
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const a = computeViewAcoustics(viewDistance);
    rampParam(nodes.washLp.frequency, a.washHz, rampSec, { now });
    rampParam(nodes.washGain.gain, a.washGain, rampSec, { now });
    rampParam(nodes.airGain.gain, a.airGain, rampSec, { now });
    rampParam(nodes.padFilter.frequency, 420 + a.closeness * 380, rampSec * 1.6, { now });
  }

  function scheduleGrain(ctx, t) {
    const scale = SOUNDSCAPE_SPEC.scaleMidi;
    const midi = scale[Math.floor(rng() * scale.length)];
    const pan = (rng() * 2 - 1) * 0.82;
    const amp = 0.012 + rng() * 0.016;

    const panner = createPanner(ctx, pan);
    panner.connect(nodes.grainBus);

    // Two partials a fifth apart read as a struck glass grain rather than a beep
    for (const [ratio, level] of [[1, 1], [3, 0.28]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi) * ratio, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp * level, t + 0.004);
      g.gain.setTargetAtTime(0.0001, t + 0.022, ratio === 1 ? 0.085 : 0.03);
      osc.connect(g);
      g.connect(panner);
      osc.start(t);
      osc.stop(t + 0.55);
    }
  }

  /**
   * Keep a rolling horizon of grains scheduled on the audio clock.
   * Called from the render loop, so it stops naturally when the scene stops.
   */
  function topUpGrains() {
    if (!nodes || still || audioEngine.isMuted()) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (grainCursor < now) grainCursor = now + 0.05;
    while (grainCursor < now + GRAIN_HORIZON_SEC) {
      grainCursor += 0.24 + rng() * 0.95;
      scheduleGrain(ctx, grainCursor);
    }
  }

  function buildContinuousBed() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, now);
    audioEngine.connectToBus(ambGain, 'ambience');

    // 1. Sea wash far below the headland
    const brownBuf = audioEngine.getNoiseBuffer('brown', {
      durationSec: 5.5,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const washSrc = ctx.createBufferSource();
    washSrc.buffer = brownBuf;
    washSrc.loop = true;

    const washLp = ctx.createBiquadFilter();
    washLp.type = 'lowpass';
    washLp.frequency.setValueAtTime(520, now);
    washLp.Q.setValueAtTime(0.75, now);

    const washGain = ctx.createGain();
    washGain.gain.setValueAtTime(0.14, now);

    // Long slow swell: the sea breathes on a ~9s cycle
    const swellLfo = ctx.createOscillator();
    swellLfo.type = 'sine';
    swellLfo.frequency.setValueAtTime(0.11, now);
    const swellDepth = ctx.createGain();
    swellDepth.gain.setValueAtTime(0.05, now);
    swellLfo.connect(swellDepth);
    swellDepth.connect(washGain.gain);

    // 2. Cold night air over the cairn
    const pinkBuf = audioEngine.getNoiseBuffer('pink', {
      durationSec: 4.0,
      seed: SOUNDSCAPE_SPEC.noiseSeed + 17,
      stereo: true,
    });
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = pinkBuf;
    airSrc.loop = true;

    const airBp = ctx.createBiquadFilter();
    airBp.type = 'bandpass';
    airBp.frequency.setValueAtTime(3100, now);
    airBp.Q.setValueAtTime(1.1, now);

    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.03, now);

    washSrc.connect(washLp);
    washLp.connect(washGain);
    washGain.connect(ambGain);
    airSrc.connect(airBp);
    airBp.connect(airGain);
    airGain.connect(ambGain);

    // 3. Cold glass drone (routed strictly to music bus)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(560, now);
    padFilter.Q.setValueAtTime(0.7, now);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padFilter.connect(padGain);
    audioEngine.connectToBus(padGain, 'music');

    // C#3 + G#3 + E4: minor triad spread over two octaves, no seventh, no resolution
    const padVoiceSpecs = [
      { midi: 49, type: 'sine', detune: -4, level: 0.4 },
      { midi: 56, type: 'triangle', detune: 5, level: 0.24 },
      { midi: 64, type: 'sine', detune: -7, level: 0.17 },
    ];
    const padOscs = padVoiceSpecs.map((spec) => {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(midiToHz(spec.midi), now);
      osc.detune.setValueAtTime(spec.detune, now);
      const vg = ctx.createGain();
      vg.gain.setValueAtTime(spec.level, now);
      osc.connect(vg);
      vg.connect(padFilter);
      osc.start(now);
      return osc;
    });

    const padLfo = ctx.createOscillator();
    padLfo.type = 'sine';
    padLfo.frequency.setValueAtTime(0.08, now);
    const padLfoDepth = ctx.createGain();
    padLfoDepth.gain.setValueAtTime(75, now);
    padLfo.connect(padLfoDepth);
    padLfoDepth.connect(padFilter.frequency);

    // 4. Grain cloud bus (music): the audible splat field
    const grainBus = ctx.createGain();
    grainBus.gain.setValueAtTime(1, now);
    audioEngine.connectToBus(grainBus, 'music');

    washSrc.start(now);
    airSrc.start(now);
    swellLfo.start(now);
    padLfo.start(now);

    nodes = {
      ambGain,
      washSrc,
      washLp,
      washGain,
      swellLfo,
      airSrc,
      airGain,
      padFilter,
      padGain,
      padOscs,
      padLfo,
      grainBus,
    };

    rampParam(ambGain.gain, 1.0, 0.6, { now });
    rampParam(padGain.gain, 0.085, 1.0, { now });
    applyView(0.4);
    grainCursor = now + 0.4;
  }

  function start() {
    if (disposed) return false;
    running = true;
    if (audioEngine.isReady()) {
      buildContinuousBed();
      return true;
    }
    if (!unsubUnlock) {
      unsubUnlock = audioEngine.onUnlock(() => {
        if (running && !disposed) buildContinuousBed();
      });
    }
    return false;
  }

  function stop() {
    running = false;
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    const now = ctx ? ctx.currentTime : 0;
    const old = nodes;
    nodes = null;

    if (ctx) {
      rampParam(old.ambGain.gain, 0, 0.14, { mode: 'linear', now });
      rampParam(old.padGain.gain, 0, 0.16, { mode: 'linear', now });
      rampParam(old.grainBus.gain, 0, 0.08, { mode: 'linear', now });
      const stopAt = now + 0.22;
      for (const s of [old.washSrc, old.airSrc, old.swellLfo, old.padLfo, ...old.padOscs]) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore already stopped sources
        }
      }
    }
  }

  /**
   * Per-frame hook: couples the sea wash to camera distance and keeps grains scheduled.
   */
  function updateView(distance) {
    if (Number.isFinite(distance) && distance !== viewDistance) {
      viewDistance = distance;
      applyView(0.2);
    }
    topUpGrains();
  }

  function setStill(flag) {
    still = Boolean(flag);
    return still;
  }

  /**
   * Render-mode tick. Pixel mode is quantized to the scale and clipped short;
   * smooth mode is a soft glass ping.
   */
  function playModeSwitch(mode = 'smooth') {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    if (now - lastTickTime < 0.08) return false;
    lastTickTime = now;

    const pixel = mode === 'pixel';
    const scale = SOUNDSCAPE_SPEC.scaleMidi;
    const steps = pixel ? [0, 2, 4, 3] : [0, 4];
    steps.forEach((stepIndex, i) => {
      const t = now + i * (pixel ? 0.034 : 0.07);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const hz = midiToHz(scale[stepIndex] + (pixel ? 12 : 0));
      osc.frequency.setValueAtTime(hz, t);
      if (pixel) osc.frequency.setValueAtTime(hz, t + 0.012);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(pixel ? 0.04 : 0.03, t + 0.003);
      g.gain.setTargetAtTime(0.0001, t + (pixel ? 0.008 : 0.02), pixel ? 0.011 : 0.06);
      osc.connect(g);
      g.connect(busNode);
      osc.start(t);
      osc.stop(t + (pixel ? 0.09 : 0.3));
    });
    return true;
  }

  /**
   * Camera-preset tick: pitch rises with the preset index, like stepping through a shelf.
   */
  function playPresetTick(index = 0, total = 4) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    if (now - lastTickTime < 0.08) return false;
    lastTickTime = now;

    const scale = SOUNDSCAPE_SPEC.scaleMidi;
    const norm = clamp(index / Math.max(1, total - 1), 0, 1);
    const midi = scale[Math.round(norm * (scale.length - 1))];
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(midi), now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.034, now + 0.005);
    g.gain.setTargetAtTime(0.0001, now + 0.02, 0.07);
    osc.connect(g);
    g.connect(busNode);
    osc.start(now);
    osc.stop(now + 0.35);
    return true;
  }

  function dispose() {
    if (disposed) return;
    stop();
    disposed = true;
    if (unsubUnlock) {
      unsubUnlock();
      unsubUnlock = null;
    }
  }

  return {
    spec: SOUNDSCAPE_SPEC,
    start,
    startAmbience: start,
    stop,
    updateView,
    setStill,
    playModeSwitch,
    playPresetTick,
    getState: () => ({ running, still, viewDistance, bedActive: Boolean(nodes) }),
    dispose,
  };
}
