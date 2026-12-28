/**
 * X28 Mastercraft — D03《穿谷巡检》 Bespoke Web Audio Soundscape
 * Palette: E major / open canyon air (E4..E6)
 * Features:
 *  - Continuous adaptive windrush pitch & bandpass filter mapped to airspeed + banking angle
 *  - Stereo wing-tip air shear shifting with bankAngle (-1..+1)
 *  - Open-canyon harmonic pad on the music bus: brightness follows airspeed, major third drops out on stall
 *  - Ascending pentatonic harmonic ring-gate chimes across gates 1..4 (+ final completion flourish)
 *  - Gentle damped stall/miss airbrake cue + crisp empowering recovery whoosh
 */

import { clamp, createSeededRng, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd03-canyon-flight',
  title: 'D03 Canyon Inspection Flight',
  key: 'E major pentatonic',
  scaleMidi: Object.freeze([64, 66, 68, 71, 73, 76, 78, 80, 83, 88]), // E4, F#4, G#4, B4, C#5, E5, F#5, G#5, B5, E6
  gateNotesMidi: Object.freeze([71, 73, 76, 80]), // B4 -> C#5 -> E5 -> G#5 (gates 1..4)
  noiseSeed: 30313,
  reverbSeed: 30347,
  windProfile: Object.freeze({
    minCutHz: 320,
    maxCutHz: 1850,
    wingShearBaseHz: 940,
  }),
});

function createPanner(ctx, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(clamp(pan, -0.9, 0.9), ctx.currentTime);
    return p;
  }
  return ctx.createGain();
}

/**
 * Pure deterministic windrush acoustic mapping from airspeed & banking angle.
 */
export function computeFlightWindParams(airspeed = 0.5, bankAngle = 0) {
  const spd = clamp(Number(airspeed) || 0, 0, 1.5);
  const bank = clamp(Number(bankAngle) || 0, -1, 1);
  const absBank = Math.abs(bank);
  const wp = SOUNDSCAPE_SPEC.windProfile;
  return {
    windCutoffHz: wp.minCutHz + clamp(spd / 1.2, 0, 1) * (wp.maxCutHz - wp.minCutHz) + absBank * 310,
    windGain: spd > 0.02 ? clamp(0.06 + Math.pow(spd, 1.15) * 0.2 + absBank * 0.06, 0, 0.34) : 0.03,
    shearHz: wp.wingShearBaseHz + absBank * 780 + spd * 260,
    shearGain: absBank * clamp(spd, 0.2, 1.2) * 0.11,
    pan: clamp(bank * 0.62, -0.72, 0.72),
    humHz: 146 + spd * 92 + absBank * 28,
  };
}

export function createCanyonFlightSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);

  let running = false;
  let disposed = false;
  let flightState = { airspeed: 0.4, bankAngle: 0, paused: false, stalled: false };
  let musicRegion = "cruise";
  let unsubUnlock = null;
  let nodes = null;

  /**
   * Region mix. `retry` trades the major third for a low E-minor drone that stays under the
   * wind ambience's lowest band-pass cutoff (320 Hz), so the two buses never share a band.
   * `padOpenHz` is how far airspeed and bank may open the region pad; retry pins it shut.
   */
  const REGION_MIX = Object.freeze({
    standby: Object.freeze({ padCutoffHz: 520, padOpenHz: 180, padGain: 0.05, thirdGain: 0.1, tensionGain: 0 }),
    cruise: Object.freeze({ padCutoffHz: 760, padOpenHz: 260, padGain: 0.085, thirdGain: 0.18, tensionGain: 0 }),
    approach: Object.freeze({ padCutoffHz: 1180, padOpenHz: 320, padGain: 0.1, thirdGain: 0.2, tensionGain: 0.03 }),
    retry: Object.freeze({ padCutoffHz: 200, padOpenHz: 0, padGain: 0.04, thirdGain: 0, tensionGain: 0.09 }),
  });

  function applyRegionMix(rampSec) {
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const mix = REGION_MIX[musicRegion] ?? REGION_MIX.cruise;
    const stall = flightState.stalled && !flightState.paused;
    const effectiveSpeed = flightState.paused ? 0 : flightState.stalled ? 0.14 : flightState.airspeed;
    const bank = flightState.paused ? 0 : Math.abs(flightState.bankAngle);
    rampParam(nodes.padFilter.frequency, mix.padCutoffHz + mix.padOpenHz * (effectiveSpeed + bank * 0.6), rampSec, { now });
    rampParam(nodes.padGain.gain, flightState.paused ? mix.padGain * 0.35 : mix.padGain + effectiveSpeed * 0.02, rampSec, { now });
    rampParam(nodes.padThirdGain.gain, stall ? 0 : mix.thirdGain, rampSec * 1.3, { now });
    rampParam(nodes.tensionGain.gain, mix.tensionGain, rampSec, { now });
  }

  function applyFlightAudio(rampSec = 0.06) {
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const effectiveSpeed = flightState.paused ? 0 : flightState.stalled ? 0.14 : flightState.airspeed;
    const p = computeFlightWindParams(effectiveSpeed, flightState.paused ? 0 : flightState.bankAngle);

    rampParam(nodes.windBp.frequency, p.windCutoffHz, rampSec, { now });
    rampParam(nodes.windGain.gain, flightState.paused ? 0.02 : p.windGain, rampSec, { now });
    rampParam(nodes.shearBp.frequency, p.shearHz, rampSec, { now });
    rampParam(nodes.shearGain.gain, flightState.paused ? 0 : p.shearGain, rampSec, { now });
    rampParam(nodes.wingHumOsc.frequency, p.humHz, rampSec * 1.3, { now });
    rampParam(nodes.wingHumGain.gain, flightState.paused ? 0 : clamp(effectiveSpeed * 0.035, 0, 0.045), rampSec, { now });

    applyRegionMix(rampSec * 1.6);

    if (nodes.flightPanner.pan) {
      rampParam(nodes.flightPanner.pan, p.pan, 0.07, { now });
    }
  }

  function buildContinuousBed() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const flightPanner = createPanner(ctx, 0);
    audioEngine.connectToBus(flightPanner, 'ambience');

    // 1. Primary canyon slipstream windrush
    const pinkBuf = audioEngine.getNoiseBuffer('pink', {
      durationSec: 4.0,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = pinkBuf;
    windSrc.loop = true;

    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.setValueAtTime(640, now);
    windBp.Q.setValueAtTime(0.85, now);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.0001, now);
    windSrc.connect(windBp);
    windBp.connect(windGain);
    windGain.connect(flightPanner);

    // 2. Banking wing-tip air shear (blooms smoothly when banking left/right)
    const whiteBuf = audioEngine.getNoiseBuffer('white', {
      durationSec: 3.0,
      seed: SOUNDSCAPE_SPEC.noiseSeed + 19,
      stereo: true,
    });
    const shearSrc = ctx.createBufferSource();
    shearSrc.buffer = whiteBuf;
    shearSrc.loop = true;

    const shearBp = ctx.createBiquadFilter();
    shearBp.type = 'bandpass';
    shearBp.frequency.setValueAtTime(1100, now);
    shearBp.Q.setValueAtTime(2.6, now);

    const shearGain = ctx.createGain();
    shearGain.gain.setValueAtTime(0, now);
    shearSrc.connect(shearBp);
    shearBp.connect(shearGain);
    shearGain.connect(flightPanner);

    // 3. Soft acoustic glider airframe resonance (gentle low sine, zero harsh buzz)
    const wingHumOsc = ctx.createOscillator();
    wingHumOsc.type = 'sine';
    wingHumOsc.frequency.setValueAtTime(190, now);
    const wingHumGain = ctx.createGain();
    wingHumGain.gain.setValueAtTime(0, now);
    wingHumOsc.connect(wingHumGain);
    wingHumGain.connect(flightPanner);

    windSrc.start(now);
    shearSrc.start(now, 0.5);
    wingHumOsc.start(now);

    // 4. Open-canyon harmonic pad (routed strictly to music bus)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(760, now);
    padFilter.Q.setValueAtTime(0.7, now);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padFilter.connect(padGain);
    audioEngine.connectToBus(padGain, 'music');

    const padThirdGain = ctx.createGain();
    padThirdGain.gain.setValueAtTime(0.18, now);
    padThirdGain.connect(padFilter);

    // E major open voicing: E3 + B3 (root/fifth) always present, G#4 (third) drops out on stall
    const padVoiceSpecs = [
      { midi: 52, type: 'sine', detune: -4, level: 0.4, target: padFilter },
      { midi: 59, type: 'triangle', detune: 5, level: 0.26, target: padFilter },
      { midi: 68, type: 'sine', detune: -6, level: 1, target: padThirdGain },
    ];
    const padOscs = padVoiceSpecs.map((spec) => {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(midiToHz(spec.midi), now);
      osc.detune.setValueAtTime(spec.detune, now);
      const vg = ctx.createGain();
      vg.gain.setValueAtTime(spec.level, now);
      osc.connect(vg);
      vg.connect(spec.target);
      osc.start(now);
      return osc;
    });

    const padLfo = ctx.createOscillator();
    padLfo.type = 'sine';
    padLfo.frequency.setValueAtTime(0.09, now);
    const padLfoDepth = ctx.createGain();
    padLfoDepth.gain.setValueAtTime(90, now);
    padLfo.connect(padLfoDepth);
    padLfoDepth.connect(padFilter.frequency);
    padLfo.start(now);

    // 5. Retry tension drone: E2 + G2 + B2, an E-minor answer to the pad's E-major third,
    // kept entirely below the wind ambience's 320 Hz floor.
    const tensionFilter = ctx.createBiquadFilter();
    tensionFilter.type = 'lowpass';
    tensionFilter.frequency.setValueAtTime(200, now);
    tensionFilter.Q.setValueAtTime(0.7, now);

    const tensionGain = ctx.createGain();
    tensionGain.gain.setValueAtTime(0, now);
    tensionFilter.connect(tensionGain);
    audioEngine.connectToBus(tensionGain, 'music');

    const tensionOscs = [
      { midi: 40, type: 'sine', detune: -5, level: 0.5 },
      { midi: 43, type: 'sine', detune: 6, level: 0.35 },
      { midi: 47, type: 'triangle', detune: -3, level: 0.22 },
    ].map((spec) => {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(midiToHz(spec.midi), now);
      osc.detune.setValueAtTime(spec.detune, now);
      const vg = ctx.createGain();
      vg.gain.setValueAtTime(spec.level, now);
      osc.connect(vg);
      vg.connect(tensionFilter);
      osc.start(now);
      return osc;
    });

    nodes = {
      flightPanner,
      windSrc,
      windBp,
      windGain,
      shearSrc,
      shearBp,
      shearGain,
      wingHumOsc,
      wingHumGain,
      padFilter,
      padGain,
      padThirdGain,
      padOscs,
      padLfo,
      tensionGain,
      tensionOscs,
    };

    applyFlightAudio(0.35);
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
      rampParam(old.windGain.gain, 0, 0.1, { mode: 'linear', now });
      rampParam(old.shearGain.gain, 0, 0.08, { mode: 'linear', now });
      rampParam(old.wingHumGain.gain, 0, 0.08, { mode: 'linear', now });
      rampParam(old.padGain.gain, 0, 0.12, { mode: 'linear', now });
      rampParam(old.tensionGain.gain, 0, 0.12, { mode: 'linear', now });
      const stopAt = now + 0.14;
      for (const s of [old.windSrc, old.shearSrc, old.wingHumOsc, old.padLfo, ...old.padOscs, ...old.tensionOscs]) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore
        }
      }
    }
  }

  function setMusicRegion(region, crossfadeSec = 0.45) {
    if (!(region in REGION_MIX)) return musicRegion;
    musicRegion = region;
    applyRegionMix(crossfadeSec);
    return musicRegion;
  }

  function updateFlight(state = {}) {
    flightState = {
      airspeed: clamp(Number(state.airspeed ?? flightState.airspeed) || 0, 0, 1.5),
      bankAngle: clamp(Number(state.bankAngle ?? flightState.bankAngle) || 0, -1, 1),
      paused: state.paused !== undefined ? Boolean(state.paused) : flightState.paused,
      stalled: state.stalled !== undefined ? Boolean(state.stalled) : flightState.stalled,
    };
    applyFlightAudio(0.055);
    return computeFlightWindParams(flightState.airspeed, flightState.bankAngle);
  }

  /**
   * Crisp ascending pentatonic ring-gate chime for gates 1..4 (+ luminous finish chord on final gate).
   */
  function playGatePass(gateIndex = 1, totalGates = 4, pan = 0, hitStopSec = 0) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    const idx = clamp(Math.floor(gateIndex) - 1, 0, SOUNDSCAPE_SPEC.gateNotesMidi.length - 1);
    const rootMidi = SOUNDSCAPE_SPEC.gateNotesMidi[idx];
    const isFinal = gateIndex >= totalGates;
    const panner = createPanner(ctx, clamp(pan, -0.75, 0.75));
    panner.connect(busNode);

    const notes = isFinal ? [rootMidi, rootMidi + 4, rootMidi + 7, 88] : [rootMidi, rootMidi + 7];
    notes.forEach((midi, i) => {
      // The root note punctuates the freeze; the rest of the arpeggio waits out the hit-stop
      // so the audio unfolds in step with the resumed render clock.
      const t = now + (i === 0 ? 0 : hitStopSec) + i * 0.052;
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi), t);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4200, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.13 : 0.095, t + 0.009);
      g.gain.setTargetAtTime(0.0001, t + 0.04, isFinal ? 0.34 : 0.19);

      osc.connect(lp);
      lp.connect(g);
      g.connect(panner);
      osc.start(t);
      osc.stop(t + (isFinal ? 1.55 : 0.85));
    });

    // Crisp slipstream gate-ring air pass
    const whiteBuf = audioEngine.getNoiseBuffer('white', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 31 });
    if (whiteBuf) {
      const src = ctx.createBufferSource();
      src.buffer = whiteBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1850 + idx * 320, now);
      bp.frequency.linearRampToValueAtTime(820, now + 0.2);
      bp.Q.setValueAtTime(2.0, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.095, now + 0.015);
      ng.gain.setTargetAtTime(0.0001, now + 0.04, 0.07);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(panner);
      src.start(now, rng() * 0.9);
      src.stop(now + 0.32);
    }
    return true;
  }

  /**
   * Gentle damped airbrake / miss cue when pausing at the 10m retry marker.
   */
  function playGateMiss({ offsetPan = 0 } = {}) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    const panner = createPanner(ctx, clamp(offsetPan, -0.75, 0.75));
    panner.connect(busNode);

    // Airbrake hiss decelerating cleanly
    const pinkBuf = audioEngine.getNoiseBuffer('pink', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 41 });
    if (pinkBuf) {
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250, now);
      bp.frequency.linearRampToValueAtTime(340, now + 0.34);
      bp.Q.setValueAtTime(1.4, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.16, now + 0.025);
      ng.gain.setTargetAtTime(0.0001, now + 0.1, 0.12);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(panner);
      src.start(now, 0.2);
      src.stop(now + 0.55);
    }

    // Soft downward woody cue (F#4 -> E4, instructive never punitive)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(66), now);
    osc.frequency.linearRampToValueAtTime(midiToHz(64), now + 0.18);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.095, now + 0.02);
    og.gain.setTargetAtTime(0.0001, now + 0.08, 0.11);
    osc.connect(og);
    og.connect(panner);
    osc.start(now);
    osc.stop(now + 0.48);
    return true;
  }

  /**
   * Empowering slipstream recovery whoosh on gate retry / relaunch.
   */
  function playRecoveryWhoosh({ pan = 0 } = {}) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    const panner = createPanner(ctx, clamp(pan, -0.7, 0.7));
    panner.connect(busNode);

    const pinkBuf = audioEngine.getNoiseBuffer('pink', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 53 });
    if (pinkBuf) {
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(380, now);
      bp.frequency.linearRampToValueAtTime(1650, now + 0.34);
      bp.Q.setValueAtTime(1.6, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.18, now + 0.09);
      ng.gain.setTargetAtTime(0.0001, now + 0.18, 0.12);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(panner);
      src.start(now, 0.45);
      src.stop(now + 0.65);
    }

    // Subtle upward wing-lift fifth (E4 -> B4)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(64), now);
    osc.frequency.linearRampToValueAtTime(midiToHz(71), now + 0.24);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.07, now + 0.04);
    og.gain.setTargetAtTime(0.0001, now + 0.14, 0.1);
    osc.connect(og);
    og.connect(panner);
    osc.start(now);
    osc.stop(now + 0.5);
    return true;
  }

  function playControlModeClick() {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.linearRampToValueAtTime(720, now + 0.025);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.004);
    g.gain.setTargetAtTime(0.0001, now + 0.01, 0.018);
    osc.connect(g);
    g.connect(busNode);
    osc.start(now);
    osc.stop(now + 0.08);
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
    updateFlight,
    setMusicRegion,
    playGatePass,
    playGateMiss,
    playRecoveryWhoosh,
    playControlModeClick,
    getState: () => ({ running, musicRegion, ...flightState }),
    dispose,
  };
}
