# X28 Mastercraft — `shared/` Audio & Game-Feel API Reference

Zero-dependency ES modules shared by the [demo collection](../OVERVIEW.md). Each entry links to its current directory and checks.
Import directly via relative paths (`../../shared/...`) — offline-ready, zero external CDN or audio files.

---

## 1. `shared/audio-engine.js`

Named Web Audio bus graph:
```
music      ─▶ musicDuck ─▶ master ─▶ masterMute ─▶ visibilityFade ─▶ softLimiter (DynamicsCompressor) ─▶ -1.2 dB ceiling ─▶ destination
ambience   ──────────────▶ master
sfx        ──────────────▶ master
ui         ──────────────▶ master
```

### Exports
- `createAudioEngine(options?)`
  - `options`: `{ volumes?: { master, music, ambience, sfx, ui }, initialMuted?: false, autoUnlock?: true, autoVisibilityFade?: true }`
  - Returns `audioEngine`:
    - `unlock(): Promise<boolean>` — Safe lazy `AudioContext` creation/resume (auto-wired on first user gesture by default).
    - `isReady(): boolean` / `isUnlocked(): boolean` / `getContext(): AudioContext | null`
    - `setMuted(muted: boolean, rampSec?: number): boolean`
    - `toggleMuted(): boolean`
    - `isMuted(): boolean`
    - `onMuteChange(cb: (muted: boolean) => void): () => void`
    - `onUnlock(cb: (engine) => void): () => void`
    - `setBusVolume(busName: 'master'|'music'|'ambience'|'sfx'|'ui', slider01: number, rampSec?: number): number` — Uses squared slider curve (`gain = clamp(s, 0, 1)^2`, `<= 0` is true mute).
    - `getBusVolume(busName): number`
    - `getBus(busName): GainNode | null`
    - `connectToBus(node, busName: 'music'|'ambience'|'sfx'|'ui')` — Enforces strict mixer routing (forbids `master` bypass).
    - `duckMusic({ depthDb = -6.5, attackSec = 0.025, holdSec = 0.08, releaseSec = 0.4 }): number` — Ducks ONLY `musicDuck`, never alters user `music` slider.
    - `createFoleyTrigger({ bus, variants, pitchSemitones, gainDb, filterJitter, cooldownMs, maxPolyphony, rng })` — Multi-variant anti-repeat Foley trigger.
    - `createBusMeter(busName, { fftSize?, smoothing? })` — Non-intrusive `AnalyserNode` tap on a named bus for objective verification (`getRms()`, `getPeak()`, `getDominantBand()`, `dispose()`). Observation only: never feeds the destination, never alters the mix.
    - `getNoiseBuffer(type: 'white'|'pink'|'brown', { durationSec, seed, stereo })` — Cached seamless zero-crossing noise buffers.
    - `getDiagnostics()` / `dispose()`
  - Debug hook: `?debug=audio` exposes the engine as `window.__X28_AUDIO__` so automated checks can read per-bus RMS instead of judging the mix by ear. Absent without the flag.
- Pure helpers: `sliderToGain(s)`, `sliderToDb(s)`, `dbToGain(db)`, `midiToHz(m)`, `semitonesToRatio(st)`, `rampParam(param, target, tcOrDur, { mode, now })`, `generateSeamlessNoiseSamples(len, opts)`, `createSeamlessNoiseBuffer(ctx, opts)`, `createImpulseResponse(ctx, opts)`, `createSeededRng(seed)`.

---

## 2. `shared/feel-engine.js`

### Exports
- `createFeelEngine(options?)`
  - Reads `prefers-reduced-motion: reduce` live AND URL query `?reducedMotion=1` (or `?reduced-motion=1`).
  - `options`: `{ shake?: { decayPerSec, maxOffsetX, maxOffsetY, maxRollRad, userStrength }, hitStop?: { maxHitStopMs, stopScale, useTimers }, flash?: { maxPerSecond }, initialReducedMotion?: boolean, onFeedback?: fn }`
  - Returns `feelEngine`:
    - `update(realDt): { realDt, simDt, timeScale, shake: { x, y, roll, intensity, trauma }, reducedMotion }` — Call once per frame with **real unscaled wall-clock `dt`**! Use `frame.simDt` to advance simulation and `frame.shake` to offset camera visuals only.
    - `addTrauma(amount: number): number` / `setTrauma(v)` / `getTrauma()`
    - `sampleShake(realDt: number, out?): { x, y, roll, intensity, trauma }`
    - `triggerHitStop(ms: number, id?: string|number, opts?): { active, token, id, durationMs, timeScale }` — ID-guarded overlapping hit-stop (`<= 150 ms`).
    - `releaseHitStop(tokenOrId): boolean` / `getTimeScale(): number` / `isHitStopActive(): boolean`
    - `requestFlash(intensity01?: number, opts?): { allowed, intensity, reason, countInWindow }` — WCAG 2.3.1 `<= 3 Hz` guard (blocked in reduced motion).
    - `feedback(tier: 'small'|'medium'|'large', context?)` — Unified tiered dispatcher.
    - `isReducedMotion(): boolean` / `setReducedMotionOverride(bool|null)` / `toggleReducedMotion()` / `onReducedMotionChange(cb)`
    - `createSquashSpring(opts?)` — Area-preserving (`scaleX * scaleY === 1.0`) spring returning strictly to `(1, 1)` (`trigger(scaleX, { reducedMotion })`, `step(dt, out, { reducedMotion })`, `getScale()`, `reset()`).
    - `createInputBuffer({ windowMs = 130 })` — `press(action)`, `step(dt)`, `has(action)`, `consume(action)`.
    - `createCoyoteTimer({ graceMs = 100 })` — `update(grounded, dt)`, `canAct()`, `consume()`, `reset()`.
    - `getDiagnostics()` / `reset()` / `dispose()`
- Standalone factories: `createCameraShake`, `createHitStopController`, `createSquashSpring`, `createInputBuffer`, `createCoyoteTimer`, `createFlashGuard`, `FEEDBACK_TIERS`.
- `createCornerControls({ container?, audioEngine?, feelEngine?, onReset?, position?: 'top-right'|'top-left'|'bottom-right'|'bottom-left', theme?: 'dark'|'light', showSound?: true, showReducedMotion?: true, toolbarLabel?, labels? })`
  - Mounts a whisper-quiet frosted icon-only pill (`>= 44x44px` hit targets, `env(safe-area-inset-*)`, ARIA `role="toolbar"`, `aria-pressed`, `:focus-visible`, stops pointer/click propagation so canvas never misfires).
  - Returns `{ element, buttons: { mute?, reducedMotion?, reset? }, sync(), destroy() }`.

---

## 3. Bespoke Wave 1 Soundscapes (`shared/soundscapes/`)

Every soundscape takes `(audioEngine, options?)` and supports `start()` / `startAmbience()` (auto-starts cleanly upon first user gesture unlock), `stop()`, `dispose()`, and `spec`.

### D01《渡影》— `shared/soundscapes/d01-rain-harbor.js`
```js
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createRainHarborSoundscape } from '../../shared/soundscapes/d01-rain-harbor.js';
const sc = createRainHarborSoundscape(audio);
sc.startAmbience();
```
- `setWorld('rain' | 'lantern')` (also accepts `'harbor' | 'market'`)
- `setHoverWater(active: boolean, pan?: number)` (`pan` in `-1..+1`)
- `triggerRipple(intensity?: number, pan?: number)` (alias: `playPuddleStep({ intensity, pan })`)
- `playDryShoreReject(pan?: number)`
- `setDiveProgress(progress01: number, phase?: 'idle'|'submerge'|'invert'|'surface'|'reduced')`
- `triggerDiscovery('boat' | 'manta')` (aliases: `playDiscoverBoat()`, `playDiscoverManta()`)
- `setCarryAmbiance('none' | 'boat' | 'manta')`

### D07《Saltmarsh 纸艺立体书》— `shared/soundscapes/d07-papercraft.js`
```js
import { createPapercraftSoundscape } from '../../shared/soundscapes/d07-papercraft.js';
const sc = createPapercraftSoundscape(audio);
sc.startAmbience();
```
- `updateFold(angleNorm01: number, velocity: number, pan?: number)` — Continuous rag-paper crease Foley tied to angular velocity; strictly silent when `velocity === 0`; auto-emits hinge micro-snaps at crease milestones.
- `playStep(onBoardwalk?: boolean, pan?: number, intensity?: number)`
- `playBloomChime(pan?: number)` — Cooldown-guarded F-Lydian bloom chime at full unfold (`88°`).
- `playCameraToggle()` — Crisp leaf-shutter click on `V` camera toggle.
- `playOffPaperTap()` — Soft muted linen-desk tap on off-paper clicks.

### D14《风中像素林》— `shared/soundscapes/d14-wind-forest.js`
```js
import { createWindForestSoundscape } from '../../shared/soundscapes/d14-wind-forest.js';
const sc = createWindForestSoundscape(audio);
sc.startAmbience();
```
- `updateGust({ intensity, pan, velocity, speciesWeights?: { oak, birch, spruce }, paused? })` — Real-time `StereoPannerNode` + species-resonant bandpass tracking (west oak ~740 Hz -> center birch ~2180 Hz -> east spruce ~1460 Hz).
- `triggerGustLaunch('west' | 'east', strength?: number)`
- `triggerLeafFlurry(pan?: number, count?: number)`
- `playForestNote({ kind?: 'auto'|'bird'|'chime', pan?, level? })`
- `setPaused(paused: boolean)` / `playResetBreeze()`

### D10《苔桥守望》— `shared/soundscapes/d10-mossbridge.js`
```js
import { createMossbridgeSoundscape } from '../../shared/soundscapes/d10-mossbridge.js';
const sc = createMossbridgeSoundscape(audio);
sc.startAmbience();
```
- `setCombatIntensity(intensity01: number)` — Vertical-layered tension bed with hysteresis (`engage >= 0.28`, `release <= 0.14`).
- `playPlaceTower('archer' | 'lantern' | 'ballista', pan?: number)`
- `playUndoTower(pan?: number)`
- `playShot('archer' | 'lantern' | 'ballista', pan?: number)`
- `playImpact('archer' | 'lantern' | 'ballista', isKill?: boolean, pan?: number)` (ballista cleanly ducks `musicDuck`)
- `playWaveHorn(waveNum?: number)`
- `playBreach()`
- `playOutcome(won: boolean)`
- `playUiHover()`

---

## 4. Bespoke Wave 2 Soundscapes (`shared/soundscapes/`)

### D02《雾里航路》— `shared/soundscapes/d02-fog-harbour.js`
```js
import { createFogHarbourSoundscape } from '../../shared/soundscapes/d02-fog-harbour.js';
const sc = createFogHarbourSoundscape(audio);
sc.startAmbience();
```
- `setTideState('high' | 'low' | 0..1)` — Crossfades high-tide surf roar vs calm low-tide channel.
- `setSailState({ speed: 0..1.2, pan?: -1..1 })` — Continuous wooden hull/water glide (silent when moored).
- `playFoghorn({ distance?: 0.2..1, pan? })` — Distant bronze maritime foghorn (`C2 + G2 + C3`).
- `playTideChange(nextTide?: 'low'|'high')`
- `playAnchorDrop(pan?)` — Multi-variant iron chain clink + muted water plunge.
- `playWashback(pan?)` — Foamy high-tide surf pushback splash.
- `playLighthouseBell(pan?)` — Resonant brass double-strike arrival bell (`musicDuck`).

### D03《穿谷巡检》— `shared/soundscapes/d03-canyon-flight.js`
```js
import { createCanyonFlightSoundscape } from '../../shared/soundscapes/d03-canyon-flight.js';
const sc = createCanyonFlightSoundscape(audio);
sc.startAmbience();
```
- `updateFlight({ airspeed: 0..1.5, bankAngle: -1..1, paused?, stalled? })` — Adaptive canyon windrush bandpass, glider frame hum, and stereo wing-tip air shear.
- `playGatePass(gateIndex: 1..4, totalGates?: 4, pan?)` — Ascending E-major pentatonic ring-gate chime (`B4 -> C#5 -> E5 -> G#5`, final flourish on gate 4).
- `playGateMiss({ offsetPan? })` — Gentle damped airbrake stall cue.
- `playRecoveryWhoosh({ pan? })` — Slipstream re-launch surge.
- `playControlModeClick()`

### D09《窗边的四个座位》— `shared/soundscapes/d09-window-seats.js`
```js
import { createWindowSeatsSoundscape } from '../../shared/soundscapes/d09-window-seats.js';
const sc = createWindowSeatsSoundscape(audio);
sc.startAmbience();
```
- `playTilePickup(pan?)` / `playTilePlace(pan?)` / `playTileSwap(pan?)` — Multi-variant ceramic/wood tactile Foley.
- `playRuleSatisfied(ruleIndex: 1..3, pan?)` — Warm rosewood marimba chime (`Eb5 -> G5 -> Bb5`).
- `playRuleConflict(pan?)` — Polite muted wood double-tap (zero harsh buzz).
- `playUndo(pan?)` / `playClear()`
- `playPuzzleSolved()` — Cozy sunlit Eb-major9 resolve chord.

### D08/D13《候潮 · 岬角观察室》— `shared/soundscapes/d08-d13-tide-weather.js`
```js
import { createTideWeatherSoundscape } from '../../shared/soundscapes/d08-d13-tide-weather.js';
const sc = createTideWeatherSoundscape(audio);
sc.startAmbience();
```
- `setWeatherPhase(phase: 0..1 | 0..100, { still?, reducedMotion? })` — Smoothly morphs dawn headland breeze (`0`) -> calm non-fatiguing drizzle tapping wet basalt (`50`) -> hushed twilight beacon hum (`100`).
- `setStill(still: boolean)` — Smoothly quiets active wind/rain motion when paused or fixed-frame.
- `playScrubTick(phase)`

### D05《林间一瞥》— `shared/soundscapes/d05-owl-glimpse.js`
```js
import { createOwlGlimpseSoundscape } from '../../shared/soundscapes/d05-owl-glimpse.js';
const sc = createOwlGlimpseSoundscape(audio);
sc.startAmbience();
```
- `playGazeShift('left'|'right'|'up'|'down'|'center', { reducedMotion? })` — Ultra-subtle velvety owl feather rustle panned toward gaze target.
- `playBlink()` — Delicate two-part eyelid blink whisper.
- `playLanternToggle(active: boolean, pan?)` — Warm brass latch + glass lantern tone.
- `playModeSwitch()`

### D04/D06/D15《微交互与折页设计系统》— `shared/soundscapes/d04-d06-d15-editorial-ui.js`
```js
import { createEditorialUiSoundscape } from '../../shared/soundscapes/d04-d06-d15-editorial-ui.js';
const sc = createEditorialUiSoundscape(audio, { quietScale: 0.7 });
```
- Whisper-quiet stationery Foley on the `ui` bus, over a quiet room-tone + Ab-major pad bed on `ambience`/`music` (respects `audio.isMuted()` and `setEnabled(bool)`):
- `start()` / `startAmbience()` / `stop()` / `setEnabled(bool)` / `isEnabled()` / `getState()` / `dispose()`
- `playAccordionFold(expanded: boolean, { reducedMotion? })`
- `playSpringTick({ reducedMotion? })`
- `playPaperToggle(isPaperMode: boolean)`
- `playItemRemove()` / `playItemUndo()` / `playFocusTick()`

### D12《原初点云匣》— `shared/soundscapes/d12-cairn-splat.js`
```js
import { createCairnSplatSoundscape, computeViewAcoustics } from '../../shared/soundscapes/d12-cairn-splat.js';
const sc = createCairnSplatSoundscape(audio);
```
- Bespoke C#-minor glass drone on `music` plus a sparse stereo cloud of tiny pitched grains kept topped-up on the audio clock (zero timers) — the audible splat field; sea wash + night air on `ambience`.
- `computeViewAcoustics(distance)` — pure `{ closeness, washHz, washGain, airGain }`; the bed opens as the camera closes in.
- `updateView(distance)` / `setStill(flag)` (silences the grain cloud) / `playModeSwitch(mode)` / `playPresetTick(index, total)`
- `start()` / `startAmbience()` / `stop()` / `getState()` / `dispose()`

---

## 4b. `shared/entry-gate.js`

Web Audio cannot start without a user gesture. Rather than shipping the sound button switched off — which makes every demo silent by default and hides that sound exists — each demo opens with one deliberate entry gesture.

```js
import { createEntryGate } from '../../shared/entry-gate.js';
createEntryGate({ audioEngine, isReducedMotion, label, hint, ariaLabel, theme: 'dark' | 'light', enabled, onEnter });
```
- Full-viewport veil (radial gradient + `backdrop-filter` blur) with a breathing ring, speaker glyph, label and hint. `role="button"`, `tabindex="0"`, Enter/Space activate.
- `enter()` calls `audioEngine.unlock()`, then fades out; under reduced motion it detaches immediately with no animation.
- `enabled: false` (or `?gate=0`) returns `null` and mounts nothing.
- Returns `{ element, isEntered(), enter(), destroy() }`.

---

## 5. Verification Status

Run automated Node verification:
```bash
node shared/verify-shared.mjs
```
- **Automated / objective checks verified**: ESM syntax across all 15 files, squared volume mapping, seamless noise buffers (`<= -1 dBTP`, zero DC, smooth loop wrap), bus topology & non-bypass routing, mute/visibility/ducking isolation, anti-repeat Foley, real-time `trauma^2` decay, ID-guarded overlapping hit-stop, exact area-preserving squash spring (`60 Hz` vs `144 Hz`), input buffer & coyote time, WCAG 2.3.1 `<= 3 Hz` flash guard, ARIA/44px corner controls, `createBusMeter` observation-only audit, entry-gate unlock/one-shot audit, zero harsh square/sawtooth waves across all 11 soundscapes, and **11/11 unique acoustic SHA-256 digests**.
- **Pending human review** (cannot be substituted by automated tests): Subjective headphone & laptop/phone speaker listening check (timbre warmth, ducking breathing feel, ambient balance) and live tactile playtest feel tuning.
