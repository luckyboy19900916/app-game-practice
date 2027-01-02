// Reuse the original envelopes, species and deterministic leaf pools.
// Both front and per-column samples include four fading gusts in addition
// to the four live slots. WebGL uses the same eight-slot limit.
export * from '../../demos/wind-pixel-forest/wind-physics.js';
import { NATIVE_W, GUST_ONSET, WAVE_SPEED, CREST_WIDTH, TAIL_WIDTH,
  DEFAULT_TREE_ANCHORS, sampleGustEnvelope } from '../../demos/wind-pixel-forest/wind-physics.js';
const SCENE_LIFETIME = GUST_ONSET + NATIVE_W / WAVE_SPEED + CREST_WIDTH + TAIL_WIDTH;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function sampleMultiGust(gusts, t, x, outObj) {
  const out = outObj ?? {};
  let wind = 0;
  let signedWind = 0;
  let absWind = 0;
  let frontEnergy = 0;
  let active = 0;
  for (let i = 0; i < gusts.length && active < 8; i += 1) {
    const gust = gusts[i];
    const localT = t - (gust.startTime ?? 0);
    const strength = gust.strength ?? 1;
    if (localT <= GUST_ONSET || localT >= SCENE_LIFETIME || strength === 0) continue;
    active += 1;
    const value = sampleGustEnvelope(localT, x, gust.dir, strength);
    wind += value;
    signedWind += (gust.dir === 'west' ? 1 : -1) * value;
    absWind += Math.abs(value);
    frontEnergy += Math.max(0, value);
  }
  out.wind = wind;
  out.signedWind = signedWind;
  out.absWind = absWind;
  out.frontEnergy = frontEnergy;
  return out;
}

export function sampleGustFrontState(gusts, t, anchors = DEFAULT_TREE_ANCHORS, outObj) {
  const out = outObj ?? {};
  const weights = out.speciesWeights ?? (out.speciesWeights = {});
  let energy = 0;
  let panSum = 0;
  let velocitySum = 0;
  let oak = 0;
  let birch = 0;
  let spruce = 0;
  let hasCrest = false;
  let hasRebound = false;
  let active = 0;
  for (let i = 0; i < gusts.length && active < 8; i += 1) {
    const gust = gusts[i];
    const localT = t - (gust.startTime ?? 0);
    const strength = gust.strength ?? 1;
    if (localT <= GUST_ONSET || localT >= SCENE_LIFETIME || strength === 0) continue;
    active += 1;
    const sign = gust.dir === 'west' ? 1 : -1;
    const distance = (localT - GUST_ONSET - CREST_WIDTH / 2) * WAVE_SPEED;
    const progress = clamp(distance / NATIVE_W, 0, 1);
    const frontX = sign === 1 ? progress * NATIVE_W : (1 - progress) * NATIVE_W;
    const magnitude = Math.abs(sampleGustEnvelope(localT, frontX, gust.dir, strength));
    energy += magnitude;
    panSum += sign * (2 * progress - 1) * magnitude;
    velocitySum += (distance > 0 && distance < NATIVE_W ? sign * WAVE_SPEED : 0)
      * magnitude;
    oak += Math.abs(sampleGustEnvelope(
      localT, (anchors.oak ?? DEFAULT_TREE_ANCHORS.oak).centerX, gust.dir, strength,
    ));
    birch += Math.abs(sampleGustEnvelope(
      localT, (anchors.birch ?? DEFAULT_TREE_ANCHORS.birch).centerX, gust.dir, strength,
    ));
    spruce += Math.abs(sampleGustEnvelope(
      localT, (anchors.spruce ?? DEFAULT_TREE_ANCHORS.spruce).centerX, gust.dir, strength,
    ));
    if (localT - GUST_ONSET < NATIVE_W / WAVE_SPEED + CREST_WIDTH) hasCrest = true;
    else hasRebound = true;
  }
  const totalWeight = oak + birch + spruce;
  weights.oak = totalWeight > 0 ? oak / totalWeight : 0;
  weights.birch = totalWeight > 0 ? birch / totalWeight : 0;
  weights.spruce = totalWeight > 0 ? spruce / totalWeight : 0;
  out.intensity = Math.min(1, energy);
  out.pan = energy > 0 ? clamp(panSum / energy, -1, 1) : 0;
  out.velocity = energy > 0 ? velocitySum / energy : 0;
  out.activePhase = hasCrest && hasRebound ? 'mixed'
    : hasCrest ? 'crest' : hasRebound ? 'rebound' : 'idle';
  return out;
}
