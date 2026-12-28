import * as THREE from './vendor/three.module.js';
import {
  SHEET_W, SHEET_D, HERO_POS, NEAR_POS, REED_CLUSTERS, CAMERA_VIEWS,
  createD07State, computeHeronKinematics, computeReedAngleDeg, getBoardwalkPlanks,
  setClickTarget, walkToggle, toggleView, setOrbitOffset, handleKeyDown,
  handleKeyUp, clearKeys, stepState, distanceToHeron,
  FOLD_TUNING, WIND, TILT_SHIFT, parseDofEnabled, clampFocusY,
  windFrontX, computeReedWindSwingDeg, computeWingWindSwingDeg, triggerWind,
  grabFold, setFoldHold, releaseFold, paperEventPitch,
} from './d07-logic.mjs';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createPapercraftSoundscape } from '../../shared/soundscapes/d07-papercraft.js';

const stage = document.getElementById('stage');
const canvas = document.getElementById('scene');
const fallback = document.getElementById('fallback');
const notice = document.getElementById('fallback-notice');
const walkBtn = document.getElementById('walkBtn');
const viewBtn = document.getElementById('viewBtn');
const walkLabel = walkBtn.querySelector('span');
const viewLabel = viewBtn.querySelector('span');
const announcement = document.getElementById('announcement');
const audioEngine = createAudioEngine();
const feelEngine = createFeelEngine();
const sc = createPapercraftSoundscape(audioEngine);
const state = createD07State(location.search, feelEngine.isReducedMotion());
// Keep the shared pill and simulation in agreement even for an explicit URL pose.
if (state.reducedMotion !== feelEngine.isReducedMotion()) {
  feelEngine.setReducedMotionOverride(state.reducedMotion);
}
const cornerControls = createCornerControls({ container: document.querySelector('main'), audioEngine, feelEngine, position: 'top-right', theme: 'light' });
let renderer = null;
let scene, camera, heronBaseGroup, heronBody, leftWing, rightWing, traveler, ripple;
let heronMaterial, wingMaterial, waterMaterial, dustGeometry;
let windInk = null;
let frameTexture = null, postScene = null, postCamera = null, postMaterial = null;
let assetsReady = false;
let contextLost = false;
let frozen = false;
let frameId = 0;
let previousTime = 0;
let visualTime = 0;
let rippleAge = 2;
let cameraAzimuth = CAMERA_VIEWS.path.azimuth;
let readoutClock = 0;
let focusY = 0.5;
let focusOverride = null;
let dofPasses = 0;
const dofEnabled = parseDofEnabled(location.search);
const radians = Math.PI / 180;
const reeds = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const rayHits = [];
const lookAt = new THREE.Vector3();
const panPoint = new THREE.Vector3();
const frameOrigin = new THREE.Vector2(0, 0);
const drawSize = new THREE.Vector2();
const marshTint = new THREE.Color('#e4e3cf');
const ivoryTint = new THREE.Color('#f4efe3');
const dustBase = new Float32Array(120);
const dustPositions = new Float32Array(120);
let paperHitPlane;

function unlockSound() {
  sc.startAmbience();
  void audioEngine.unlock().catch(() => {});
}
document.addEventListener('pointerdown', unlockSound, { once: true, capture: true });
document.addEventListener('keydown', unlockSound, { once: true, capture: true });
document.addEventListener('keydown', e => { if (e.key === 'Tab') document.body.classList.add('kbd'); }, true);
document.addEventListener('pointerdown', () => document.body.classList.remove('kbd'), true);
function explored() { document.body.classList.add('explored'); }
setTimeout(explored, 14000);

function syncMotion(rm) {
  state.reducedMotion = rm;
  document.body.classList.toggle('reduced-motion', rm);
  if (rm && ripple) ripple.visible = false;
  updateReadout();
}
const unsubscribeMotion = feelEngine.onReducedMotionChange(syncMotion);

function updateReadout() {
  const kin = computeHeronKinematics(state.foldNorm);
  stage.dataset.distance = distanceToHeron(state.player.x, state.player.z).toFixed(3);
  stage.dataset.hinge = kin.baseDeg.toFixed(2);
  stage.dataset.view = state.viewTarget ? 'shore' : 'path';
  stage.dataset.bloomed = String(kin.bloomed);
  stage.dataset.concealed = String(kin.concealed);
  stage.dataset.reducedMotion = String(state.reducedMotion);
  stage.dataset.wing = state.pieces.wing.angle.toFixed(3);
  stage.dataset.neck = state.pieces.neck.angle.toFixed(3);
  stage.dataset.foldHold = state.foldHold ?? '';
  stage.dataset.wind = state.wind.active ? '1' : '0';
  stage.dataset.dof = String(dofEnabled);
  const walkText = distanceToHeron(state.player.x, state.player.z) > 1.5 ? 'Walk closer' : 'Return';
  const viewText = state.viewTarget ? 'Path view' : 'Shore view';
  if (walkLabel.textContent !== walkText) walkLabel.textContent = walkText;
  if (viewLabel.textContent !== viewText) viewLabel.textContent = viewText;
}
syncMotion(state.reducedMotion);
function changeView() {
  toggleView(state);
  sc.playCameraToggle();
  updateReadout();
  explored();
}
function markTarget(x, z) {
  if (!ripple) return;
  ripple.position.set(x, 0.023, z);
  rippleAge = 0;
  ripple.visible = true;
  ripple.scale.setScalar(1);
  ripple.material.opacity = 0.46;
}
function walkToHeron() {
  const result = setClickTarget(state, NEAR_POS[0], NEAR_POS[1]);
  markTarget(NEAR_POS[0], NEAR_POS[1]);
  updateReadout();
  return result;
}
// Inspection returns frozen snapshots, never a mutable reference into the simulation.
Object.defineProperty(window, '__D07__', { configurable: false, writable: false, value: Object.freeze({
  get state() {
    return Object.freeze({ ...state, player: Object.freeze({ ...state.player }),
      target: state.target ? Object.freeze({ ...state.target }) : null, keys: Object.freeze(Array.from(state.keys)) });
  },
  getReadout() { updateReadout(); return Object.freeze({ ...stage.dataset }); },
  walkToHeron,
  toggleView: changeView,
  getDof() {
    return Object.freeze({ enabled: dofEnabled, focusY, passes: dofPasses, bandHalf: TILT_SHIFT.bandHalf,
      falloff: TILT_SHIFT.falloff, maxRadius: TILT_SHIFT.maxRadius, taps: TILT_SHIFT.taps });
  },
  setFocusY(value) {
    focusOverride = Number.isFinite(value) ? clampFocusY(value) : null;
    if (focusOverride !== null) focusY = focusOverride;
  },
  setFrozen(value) {
    frozen = Boolean(value);
    if (frozen) cancelAnimationFrame(frameId);
    else if (assetsReady && !contextLost) { previousTime = 0; frameId = requestAnimationFrame(animate); }
  },
  renderNow(withDof = dofEnabled) { renderFrame(Boolean(withDof)); },
  dofProbe() { return dofProbe(); },
  dofKernelProbe(yNorms) { return dofKernelProbe(yNorms); },
  overHeron(clientX, clientY) { return pointerOverHeron({ clientX, clientY }); },
  heronScreen() {
    const rect = canvas.getBoundingClientRect();
    panPoint.set(HERO_POS[0], 0.55, HERO_POS[1]).project(camera);
    return Object.freeze({ x: rect.left + (panPoint.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-panPoint.y * 0.5 + 0.5) * rect.height });
  },
  projectPoint(x, y, z) {
    const rect = canvas.getBoundingClientRect();
    panPoint.set(x, y, z).project(camera);
    return Object.freeze({ x: rect.left + (panPoint.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-panPoint.y * 0.5 + 0.5) * rect.height });
  },
  grabWing(angle) { return grabFold(state, 'wing', angle); },
  setWing(angle) { return setFoldHold(state, angle); },
  releaseWing() { return releaseFold(state); },
  triggerGust() { return triggerWind(state.wind); },
  getWind() { return Object.freeze({ active: state.wind.active, clock: state.wind.clock, front: windFrontX(state.wind) }); },
  /** The lean actually applied to each reed cluster this frame, in degrees. */
  reedLeans() {
    return Object.freeze(REED_CLUSTERS.map(cluster => {
      const card = reeds.find(entry => entry.cluster === cluster);
      return Object.freeze({ id: cluster.id, kind: cluster.kind, x: cluster.x, z: cluster.z,
        leanDeg: card ? -card.root.rotation.z / radians : 0 });
    }));
  },
  wingGustDeg() { return computeWingWindSwingDeg(state.wind); },
  getAudio() { return sc.getState(); },
}) });

for (const button of [walkBtn, viewBtn]) {
  button.addEventListener('pointerdown', e => e.stopPropagation());
  button.addEventListener('keydown', e => e.stopPropagation());
}
walkBtn.addEventListener('click', e => {
  e.stopPropagation();
  walkToggle(state);
  markTarget(state.target?.x ?? state.player.x, state.target?.z ?? state.player.z);
  explored();
  updateReadout();
});
viewBtn.addEventListener('click', e => { e.stopPropagation(); changeView(); });
stage.addEventListener('keydown', e => {
  const result = handleKeyDown(state, e.key, {
    isStageFocused: document.activeElement === stage, repeat: e.repeat,
    ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey,
  });
  if (result.handled) { e.preventDefault(); explored(); }
  if (result.action === 'toggleView') { sc.playCameraToggle(); updateReadout(); }
  if (result.action === 'toggleFoldHold' || result.action === 'nudgeFoldHold' || result.action === 'triggerWind') updateReadout();
});
stage.addEventListener('keyup', e => { if (handleKeyUp(state, e.key).handled) e.preventDefault(); });
stage.addEventListener('blur', () => clearKeys(state));
window.addEventListener('blur', () => { clearKeys(state); cancelDrag(); sc.updateFold(state.foldNorm, 0, 0); });

let activePointer = -1;
let downX = 0, downY = 0, orbitStartAz = 0, orbitStartEl = 0, dragging = false;
let grabbing = false, grabStartAngle = 0;
function cancelDrag() {
  activePointer = -1;
  dragging = false;
  if (grabbing) {
    grabbing = false;
    releaseFold(state);
  }
  stage.classList.remove('dragging', 'grabbing');
}
function pointerRay(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.set((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  rayHits.length = 0;
}
function pointerOverHeron(e) {
  if (!assetsReady || contextLost || !heronBaseGroup) return false;
  pointerRay(e);
  raycaster.intersectObject(heronBaseGroup, true, rayHits);
  return rayHits.length > 0;
}
canvas.addEventListener('pointerdown', e => {
  if (activePointer !== -1 || !e.isPrimary || e.button !== 0) return;
  stage.focus({ preventScroll: true });
  activePointer = e.pointerId;
  downX = e.clientX; downY = e.clientY;
  orbitStartAz = state.orbitAz; orbitStartEl = state.orbitEl;
  dragging = false;
  canvas.setPointerCapture(e.pointerId);
  // A press that lands on the heron takes the wing flap in hand instead of orbiting.
  if (pointerOverHeron(e)) {
    grabbing = true;
    grabStartAngle = state.pieces.wing.angle;
    grabFold(state, 'wing', grabStartAngle);
    stage.classList.add('grabbing');
    explored();
  }
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== activePointer) return;
  const dx = e.clientX - downX, dy = e.clientY - downY;
  if (grabbing) {
    // Drag up opens the flap, drag down closes it; release hands it back to the spring.
    const rect = canvas.getBoundingClientRect();
    setFoldHold(state, grabStartAngle - dy / (rect.height * 0.42));
    return;
  }
  if (Math.hypot(dx, dy) >= 6) dragging = true;
  if (dragging) {
    stage.classList.add('dragging');
    setOrbitOffset(state, orbitStartAz - dx * 0.003, orbitStartEl + dy * 0.002);
    explored();
  }
});
canvas.addEventListener('pointerup', e => {
  if (e.pointerId !== activePointer) return;
  if (!dragging && !grabbing && Math.hypot(e.clientX - downX, e.clientY - downY) < 6 && assetsReady && !contextLost) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    rayHits.length = 0;
    raycaster.intersectObject(paperHitPlane, false, rayHits);
    const hit = rayHits[0];
    const result = setClickTarget(state, hit ? hit.point.x : 999, hit ? hit.point.z : 999);
    if (result.accepted) markTarget(hit.point.x, hit.point.z);
    else sc.playOffPaperTap();
    explored();
    updateReadout();
  }
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  cancelDrag();
});
canvas.addEventListener('pointercancel', cancelDrag);
canvas.addEventListener('lostpointercapture', cancelDrag);

function showFallback(message) {
  fallback.hidden = false;
  canvas.style.visibility = 'hidden';
  notice.textContent = message;
  stage.dataset.renderer = 'svg';
  walkBtn.disabled = viewBtn.disabled = true;
}
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  contextLost = true;
  cancelAnimationFrame(frameId);
  clearKeys(state);
  sc.updateFold(state.foldNorm, 0, 0);
  showFallback('The paper landscape is resting. Restoring the 3D view…');
});
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false;
  if (!assetsReady) return;
  try {
    renderer.compile(scene, camera);
    resumeScene();
  } catch (error) { showFallback('The 3D view is unavailable. Enjoy this quiet paper study.'); console.error(error); }
});

async function loadTextures() {
  const names = ['table-linen', 'paper-albedo', 'paper-bump', 'marsh-map-albedo', 'heron-body-tex', 'heron-wing-tex', 'reeds-cutout', 'lighthouse-cutout', 'boardwalk-cutout'];
  const loader = new THREE.TextureLoader();
  const textures = await Promise.all(names.map(name => loader.loadAsync(`./assets/${name}.png`)));
  const result = {};
  textures.forEach((texture, index) => {
    texture.colorSpace = names[index] === 'paper-bump' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    result[names[index]] = texture;
  });
  for (const name of ['table-linen', 'paper-albedo', 'paper-bump']) {
    result[name].wrapS = result[name].wrapT = THREE.RepeatWrapping;
  }
  result['table-linen'].repeat.set(17.5, 12.5);
  return result;
}
function cutout(texture, width, height, bump, sole = 1) {
  const geometry = new THREE.PlaneGeometry(width, height);
  geometry.translate(0, height * (sole - 0.5), 0);
  const material = new THREE.MeshStandardMaterial({ map: texture, bumpMap: bump, bumpScale: 0.012, roughness: 0.91, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.45 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texture, alphaTest: 0.45, side: THREE.DoubleSide });
  return mesh;
}
function buildScene(tex) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#b7ac96');
  scene.fog = new THREE.Fog('#b7ac96', 24, 65);
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  scene.add(new THREE.HemisphereLight('#fff4d9', '#948a70', 2.0));
  const sun = new THREE.DirectionalLight('#fff0ce', 3.1);
  sun.position.set(-3.5, 8, 4.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 0.5, far: 25 });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00012;
  sun.shadow.radius = 3;
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#edf1e4', 1.15);
  fill.position.set(5, 5.5, -6);
  scene.add(fill);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(140, 100), new THREE.MeshStandardMaterial({ map: tex['table-linen'], roughness: 0.94 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.24;
  table.receiveShadow = true;
  scene.add(table);
  // Irregular outer vertices create actual deckled edge silhouettes in the stack.
  for (let layer = 0; layer < 4; layer++) {
    const geometry = new THREE.BoxGeometry(10.04 + (3 - layer) * 0.018, 0.047, 6.43 + (3 - layer) * 0.014, 64, 1, 40);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getZ(i);
      positions.setXYZ(i, x + Math.sin(z * 81 + layer) * 0.008, positions.getY(i) + Math.sin(x * 72 + z * 51) * 0.003, z + Math.cos(x * 91 + layer) * 0.008);
    }
    geometry.computeVertexNormals();
    const board = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: tex['paper-albedo'], bumpMap: tex['paper-bump'], bumpScale: 0.018, color: ['#c9bba0', '#e5dbc4', '#d8ceb6', '#efe6d2'][layer], roughness: 0.94 }));
    board.position.set((layer % 2) * 0.012, -0.195 + layer * 0.049, (layer % 2) * 0.009);
    board.castShadow = board.receiveShadow = true;
    scene.add(board);
  }
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SHEET_W, SHEET_D), new THREE.MeshStandardMaterial({ map: tex['marsh-map-albedo'], bumpMap: tex['paper-bump'], bumpScale: 0.022, roughness: 0.90 }));
  sheet.rotation.x = -Math.PI / 2;
  sheet.receiveShadow = true;
  scene.add(sheet);
  paperHitPlane = new THREE.Mesh(new THREE.PlaneGeometry(SHEET_W, SHEET_D), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
  paperHitPlane.rotation.x = -Math.PI / 2;
  scene.add(paperHitPlane);
  waterMaterial = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, map: { value: tex['marsh-map-albedo'] } },
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform float time; uniform sampler2D map; varying vec2 vUv;
      void main(){
        vec2 mapUv=vec2(vUv.x, 1.0-(0.08+(1.0-vUv.y)*2.34)/6.4);
        vec3 pigment=texture2D(map,mapUv).rgb;
        float water=smoothstep(0.015,0.11,pigment.g-pigment.r);
        float edge=smoothstep(0.,.12,vUv.y)*smoothstep(0.,.08,1.-vUv.y)*smoothstep(0.,.03,vUv.x)*smoothstep(0.,.03,1.-vUv.x);
        float wave=sin(vUv.x*146.+sin(vUv.y*58.+time*.25)*2.+time*.35);
        float glint=pow(max(0.,wave),22.)*.10;
        gl_FragColor=vec4(.93,.91,.72,water*edge*(.025+glint));
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(9.86, 2.34), waterMaterial);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.005, -1.95);
  scene.add(water);
  const planks = getBoardwalkPlanks();
  planks.forEach((plank, idx) => {
    const geometry = new THREE.PlaneGeometry(plank.width, plank.depth);
    // Slice one individual driftwood board (1/11th width) per plank from boardwalk-cutout.png.
    const slice = idx % 11;
    const u0 = (slice + 0.08) / 11;
    const u1 = (slice + 0.92) / 11;
    const uv = geometry.attributes.uv;
    uv.setXY(0, u0, 0.92); uv.setXY(1, u1, 0.92);
    uv.setXY(2, u0, 0.08); uv.setXY(3, u1, 0.08);
    uv.needsUpdate = true;
    const material = new THREE.MeshStandardMaterial({
      map: tex['boardwalk-cutout'], bumpMap: tex['paper-bump'], bumpScale: 0.015,
      roughness: 0.92, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.35,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.rotation.set(-Math.PI / 2, 0, 0);
    const mount = new THREE.Group();
    mount.position.set(plank.x, 0.018, plank.z);
    mount.rotation.y = plank.rotationY;
    mount.add(mesh);
    scene.add(mount);
  });
  // Each cluster is two crossed fold-cards with per-cluster yaw/size variation, so both camera
  // angles see lit faces of the same pigment (single planes bleached front-lit and darkened back-lit).
  // The root group carries the wind lean, so both cards of a cluster bow together.
  REED_CLUSTERS.forEach((cluster, index) => {
    const baseYaw = Math.sin(index * 12.9898) * 0.35;
    const size = 0.88 + (Math.sin(index * 78.233) * 0.5 + 0.5) * 0.3;
    const root = new THREE.Group();
    root.position.set(cluster.x, 0.009, cluster.z);
    scene.add(root);
    for (const offset of [-0.62, 0.62]) {
      const yaw = new THREE.Group();
      yaw.position.set(offset * 0.05, 0, 0);
      yaw.rotation.y = baseYaw + offset;
      const hinge = new THREE.Group();
      const mesh = cutout(tex['reeds-cutout'], cluster.height * 1.8 * size, cluster.height * size, tex['paper-bump']);
      mesh.material.color.set('#d4caae');
      hinge.add(mesh);
      yaw.add(hinge);
      root.add(yaw);
      reeds.push({ hinge, root, cluster });
    }
  });
  // A pale ink wind line printed on the sheet; the gust front drags it left -> right.
  windInk = new THREE.Group();
  windInk.position.y = 0.007;
  windInk.visible = false;
  for (const strand of [
    { shift: 0, width: 0.055, alpha: 0.5, warp: 1 },
    { shift: -0.17, width: 0.03, alpha: 0.32, warp: 1.25 },
    { shift: 0.15, width: 0.024, alpha: 0.28, warp: 0.8 },
  ]) {
    const positions = [];
    const colors = [];
    const indices = [];
    const segments = 48;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const z = -3.05 + 6.1 * u;
      const warp = WIND.frontWarp * Math.sin(z * 1.1 + 0.4) * strand.warp + Math.sin(z * 3.1 + strand.shift * 40) * 0.035;
      const fade = Math.pow(Math.sin(Math.PI * u), 0.6) * strand.alpha;
      positions.push(strand.shift + warp - strand.width / 2, 0, z, strand.shift + warp + strand.width / 2, 0, z);
      colors.push(1, 1, 1, fade, 1, 1, 1, fade);
      if (i < segments) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    geometry.setIndex(indices);
    windInk.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color: '#6f8791', vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
    })));
  }
  scene.add(windInk);
  const lighthouseHinge = new THREE.Group();
  lighthouseHinge.position.set(-3.75, 0.006, -2.42);
  lighthouseHinge.rotation.x = -Math.PI / 2 + 84 * radians;
  const lighthouse = cutout(tex['lighthouse-cutout'], 1.2, 1.45, tex['paper-bump']);
  lighthouseHinge.add(lighthouse);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffdf9a' }));
  beacon.position.set(0, 1.22, 0.014);
  lighthouseHinge.add(beacon);
  scene.add(lighthouseHinge);
  for (let i = 0; i < 3; i++) {
    const shape = new THREE.Shape();
    const width = 3.0 + i * 0.18;
    shape.moveTo(-width / 2, 0);
    for (let j = 0; j <= 18; j++) {
      const x = -width / 2 + width * j / 18;
      shape.lineTo(x, Math.sin(Math.PI * j / 18) * (0.32 + i * 0.075) + Math.sin(j * 1.8) * 0.035);
    }
    shape.lineTo(width / 2, 0); shape.closePath();
    const hillGeo = new THREE.ShapeGeometry(shape);
    const hp = hillGeo.attributes.position;
    for (let v = 0; v < hp.count; v++) {
      const vx = hp.getX(v), vy = hp.getY(v);
      // Gentle origami center-fold ridge so both Path and Shore views catch paper-fold light across two planes.
      hp.setZ(v, (1 - Math.abs(vx) / (width * 0.5)) * 0.14 * Math.min(1, vy * 3 + 0.25));
    }
    hillGeo.computeVertexNormals();
    const hill = new THREE.Mesh(hillGeo, new THREE.MeshStandardMaterial({ color: ['#c8ceb8', '#dbdcca', '#bcc7b2'][i], emissive: '#5a5a44', emissiveIntensity: 0.18, map: tex['paper-albedo'], bumpMap: tex['paper-bump'], bumpScale: 0.022, side: THREE.DoubleSide, roughness: 0.94, flatShading: true }));
    hill.position.set(-3.2 + i * 3.15, 0.01, -2.92 + (i % 2) * 0.10);
    hill.rotation.x = -0.12 - i * 0.04;
    hill.castShadow = hill.receiveShadow = true;
    const rim = new THREE.Mesh(hillGeo, new THREE.MeshStandardMaterial({ color: '#f5eedc', map: tex['paper-albedo'], side: THREE.DoubleSide, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
    rim.scale.set(1.025, 1.09, 1);
    rim.position.y = -0.004;
    hill.add(rim);
    scene.add(hill);
  }
  heronBaseGroup = new THREE.Group();
  heronBaseGroup.name = 'heronBaseGroup';
  heronBaseGroup.position.set(HERO_POS[0], 0.008, HERO_POS[1]);
  // Yaw first, then hinge: the bird lies east along the shoreline and lifts with its face toward the
  // path camera, so no unfold angle passes edge-on to the main view.
  heronBaseGroup.rotation.order = 'YXZ';
  heronBaseGroup.rotation.y = Math.PI / 2;
  const body = cutout(tex['heron-body-tex'], 1.95, 1.95, tex['paper-bump'], 486 / 512);
  // Soles lie on the local hinge, even as the body pitches through 85 degrees.
  body.geometry.translate(0.055, 0, 0);
  heronMaterial = body.material;
  // Flat at 3° the heron reads as part of the printed watercolor page; it gains body and opacity as it lifts.
  heronMaterial.transparent = true;
  heronBaseGroup.add(body);
  heronBody = body;
  wingMaterial = new THREE.MeshStandardMaterial({ map: tex['heron-wing-tex'], bumpMap: tex['paper-bump'], bumpScale: 0.016, roughness: 0.93, alphaTest: 0.45, side: THREE.DoubleSide, transparent: true });
  function makeWing(name, separation) {
    const hinge = new THREE.Group();
    hinge.name = name;
    hinge.position.set(-0.08, 1.02, separation);
    const mesh = cutout(tex['heron-wing-tex'], 1.12, 0.86, tex['paper-bump'], 0.5);
    // Keep shoulder at local x=0; mirror horizontally so leading edge stays UP, feathers hang DOWN, sweeping toward tail (-X).
    mesh.geometry.translate(0.50, -0.04, 0);
    mesh.scale.x = -1;
    mesh.material.dispose();
    mesh.material = wingMaterial;
    hinge.add(mesh);
    heronBaseGroup.add(hinge);
    return hinge;
  }
  leftWing = makeWing('leftWing', 0.024);
  rightWing = makeWing('rightWing', -0.024);
  scene.add(heronBaseGroup);
  traveler = new THREE.Group();
  const coatMaterial = new THREE.MeshStandardMaterial({ color: '#c96c4a', map: tex['paper-albedo'], bumpMap: tex['paper-bump'], bumpScale: 0.024, roughness: 0.96, flatShading: true });
  const coat = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.40, 5), coatMaterial);
  coat.position.y = 0.21;
  coat.castShadow = coat.receiveShadow = true;
  traveler.add(coat);
  const hood = new THREE.Mesh(new THREE.OctahedronGeometry(0.102), new THREE.MeshStandardMaterial({ color: '#e29771', bumpMap: tex['paper-bump'], bumpScale: 0.015, flatShading: true, roughness: 0.95 }));
  hood.position.set(0, 0.47, -0.016);
  hood.rotation.z = 0.3;
  hood.castShadow = true;
  traveler.add(hood);
  const cape = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.31, 3), coatMaterial);
  cape.position.set(0, 0.24, 0.09); cape.rotation.x = -0.35; cape.castShadow = true;
  traveler.add(cape);
  scene.add(traveler);
  ripple = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.185, 56), new THREE.MeshBasicMaterial({ color: '#9a8055', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  ripple.rotation.x = -Math.PI / 2;
  ripple.visible = false;
  scene.add(ripple);
  for (let i = 0; i < 40; i++) {
    dustBase[i * 3] = Math.sin(i * 127.1) * 5.8;
    dustBase[i * 3 + 1] = 0.5 + (Math.sin(i * 71.7) * 0.5 + 0.5) * 2.5;
    dustBase[i * 3 + 2] = Math.cos(i * 39.1) * 3.9;
  }
  dustPositions.set(dustBase);
  dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3).setUsage(THREE.DynamicDrawUsage));
  const dustMaterial = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(36./-p.z,1.,3.);}',
    fragmentShader: 'void main(){float a=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.93,.72,a*.24);}',
  });
  scene.add(new THREE.Points(dustGeometry, dustMaterial));
}

function buildDofPipeline() {
  postMaterial = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: null },
      uRadiusScale: { value: new THREE.Vector2(1, 1) },
      uFocusY: { value: 0.5 },
      uBandHalf: { value: TILT_SHIFT.bandHalf },
      uBandEpsilon: { value: TILT_SHIFT.bandEpsilon },
      uFalloff: { value: TILT_SHIFT.falloff },
      uMaxRadius: { value: TILT_SHIFT.maxRadius },
      uGoldenAngle: { value: TILT_SHIFT.goldenAngle },
      uTaps: { value: TILT_SHIFT.taps },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    // Tilt-shift: a horizontal focal band stays pixel-identical, everything outside it is
    // blurred on a golden-angle (Vogel) disc so the page reads as a miniature.
    fragmentShader: `uniform sampler2D tScene;
      uniform vec2 uRadiusScale;
      uniform float uFocusY, uBandHalf, uBandEpsilon, uFalloff, uMaxRadius, uGoldenAngle;
      uniform int uTaps;
      varying vec2 vUv;
      void main(){
        float distance = abs(vUv.y - uFocusY) - uBandHalf;
        if (distance <= uBandEpsilon) {
          gl_FragColor = texelFetch(tScene, ivec2(gl_FragCoord.xy), 0);
          return;
        }
        float radius = uMaxRadius * pow(min(1.0, distance / uFalloff), 1.35);
        vec2 disc = radius * uRadiusScale;
        vec3 sum = texelFetch(tScene, ivec2(gl_FragCoord.xy), 0).rgb;
        float weight = 1.0;
        for (int i = 0; i < 64; i++) {
          if (i >= uTaps) break;
          float t = (float(i) + 0.5) / float(uTaps);
          float angle = float(i) * uGoldenAngle;
          sum += texture2D(tScene, vUv + sqrt(t) * disc * vec2(cos(angle), sin(angle))).rgb;
          weight += 1.0;
        }
        gl_FragColor = vec4(sum / weight, 1.0);
      }`,
  });
  postScene = new THREE.Scene();
  postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMaterial);
  quad.frustumCulled = false;
  postScene.add(quad);
}
function resize() {
  if (!renderer || !camera) return;
  const width = stage.clientWidth, height = stage.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  if (postMaterial) {
    renderer.getDrawingBufferSize(drawSize);
    frameTexture?.dispose();
    frameTexture = new THREE.FramebufferTexture(drawSize.x, drawSize.y);
    frameTexture.magFilter = THREE.LinearFilter;
    frameTexture.minFilter = THREE.LinearFilter;
    postMaterial.uniforms.tScene.value = frameTexture;
    postMaterial.uniforms.uRadiusScale.value.set(drawSize.y / drawSize.x, 1);
  }
  updateCamera();
}
window.addEventListener('resize', resize);
function updateCamera() {
  const blend = state.viewBlend;
  const path = CAMERA_VIEWS.path, shore = CAMERA_VIEWS.shore;
  // Shortest arc keeps the camera transition at a measured, gentle pace.
  // Portrait screens turn the folio's long axis into depth so the subject stays legible at 390px.
  const portrait = THREE.MathUtils.clamp((1 - camera.aspect) / 0.5, 0, 1);
  const pathAz = path.azimuth - 0.62 * portrait, shoreAz = shore.azimuth - 0.62 * portrait;
  let arc = shoreAz - pathAz;
  if (arc > Math.PI) arc -= Math.PI * 2;
  cameraAzimuth = pathAz + arc * blend + state.orbitAz;
  const elevation = THREE.MathUtils.lerp(path.elevation, shore.elevation, blend) + 0.14 * blend * portrait + state.orbitEl;
  const distance = THREE.MathUtils.lerp(path.distance, shore.distance, blend)
    * Math.max(1.3, 1.5 / camera.aspect * (1 - 0.30 * portrait))
    * (1 - 0.2 * blend * (1 - portrait) + 0.14 * blend * portrait);
  lookAt.set(
    THREE.MathUtils.lerp(path.lookTarget[0], shore.lookTarget[0], blend) * (1 - 0.85 * portrait * blend),
    THREE.MathUtils.lerp(path.lookTarget[1], shore.lookTarget[1], blend),
    THREE.MathUtils.lerp(path.lookTarget[2], shore.lookTarget[2], blend) * (1 - 0.85 * portrait * blend)
      - 0.30 * portrait * (1 - blend) + 0.45 * portrait * blend,
  );
  // Nudge framing toward the viewer so the near paper edge keeps a margin above the screen bottom.
  lookAt.x += Math.sin(cameraAzimuth) * 0.65 * (1 - blend) * (1 - 0.7 * portrait);
  lookAt.z += Math.cos(cameraAzimuth) * 0.65 * (1 - blend) * (1 - 0.7 * portrait);
  camera.position.set(lookAt.x + Math.sin(cameraAzimuth) * Math.cos(elevation) * distance,
    lookAt.y + Math.sin(elevation) * distance,
    lookAt.z + Math.cos(cameraAzimuth) * Math.cos(elevation) * distance);
  camera.lookAt(lookAt);
  camera.updateMatrixWorld();
  // Keep the close-range atmosphere equally delicate when the mobile camera backs up.
  scene.fog.near = distance + 12;
  scene.fog.far = distance + 48;
}
function updatePaperPose() {
  const kin = computeHeronKinematics(state.foldNorm);
  heronBaseGroup.rotation.x = Math.PI / 2 - kin.baseDeg * radians;
  heronMaterial.color.copy(marshTint).lerp(ivoryTint, kin.revealWarmth);
  heronMaterial.opacity = 0.34 + 0.66 * kin.revealWarmth;
  wingMaterial.color.copy(heronMaterial.color);
  // The wing and neck flaps run their own spring machine, so they overshoot, flutter and nest.
  const wingAngle = state.pieces.wing.angle;
  const neckAngle = state.pieces.neck.angle;
  const gust = computeWingWindSwingDeg(state.wind) * radians;
  wingMaterial.opacity = heronMaterial.opacity * (0.25 + 0.75 * Math.min(1, wingAngle));
  const breath = state.reducedMotion ? 0 : Math.sin(visualTime * 1.7) * 0.024 * Math.min(1, wingAngle);
  // Wings stay tucked compactly along the heron's back when flat, fanning gracefully outward & upward on bloom.
  leftWing.rotation.set(0, 0.08 + wingAngle * 0.62 + breath, -0.34 + wingAngle * 0.54 - gust);
  rightWing.rotation.set(0, -0.08 - wingAngle * 0.68 - breath, -0.34 + wingAngle * 0.62 - gust);
  leftWing.scale.setScalar(0.46 + wingAngle * 0.54);
  rightWing.scale.copy(leftWing.scale);
  // The neck strut lifts the wing shoulders: the nested linkage is visible, not implied.
  leftWing.position.y = rightWing.position.y = 1.02 + 0.05 * neckAngle;
  heronBody.scale.y = 0.93 + 0.07 * neckAngle;
  for (let i = 0; i < reeds.length; i++) {
    const { hinge, root, cluster } = reeds[i];
    hinge.rotation.x = -Math.PI / 2 + computeReedAngleDeg(cluster, state.player.x, state.player.z, state.foldNorm) * radians;
    // The gust front bows each cluster toward +x as it passes; horizon reeds stay poised.
    root.rotation.z = cluster.kind === 'horizon' ? 0 : -computeReedWindSwingDeg(state.wind, cluster) * radians;
  }
  const front = windFrontX(state.wind);
  if (front === null) {
    windInk.visible = false;
  } else {
    const strength = Math.min(1, (SHEET_W / 2 - 0.15 - Math.abs(front)) / 0.9);
    windInk.visible = strength > 0;
    windInk.position.x = front;
    for (const strand of windInk.children) strand.material.opacity = Math.max(0, strength) * 0.85;
  }
}
function applyDofPass() {
  renderer.copyFramebufferToTexture(frameOrigin, frameTexture);
  postMaterial.uniforms.uFocusY.value = focusY;
  renderer.render(postScene, postCamera);
  dofPasses++;
}
function renderFrame(withDof) {
  renderer.render(scene, camera);
  if (withDof && postMaterial && frameTexture) applyDofPass();
}
/**
 * Measure the blur the tilt-shift pass actually applies: draw a single white pixel on a black
 * frame, run the pass over it, and report how far the impulse spreads on that row.
 */
function dofKernelProbe(yNorms) {
  const gl = renderer.getContext();
  const ratio = renderer.getPixelRatio();
  renderer.getDrawingBufferSize(drawSize);
  const width = drawSize.x, height = drawSize.y;
  const buffer = new Uint8Array(width * height * 4);
  renderer.setRenderTarget(null);
  renderer.setScissorTest(false);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  const centreX = Math.floor(width / 2);
  const measured = [];
  for (const yNorm of yNorms) {
    const row = Math.floor(yNorm * height);
    renderer.setScissor(centreX / ratio, row / ratio, 1 / ratio, 1 / ratio);
    renderer.setScissorTest(true);
    renderer.setClearColor(0xffffff, 1);
    renderer.clear();
    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 1);
    applyDofPass();
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, buffer);
    let left = 0, right = 0, lit = 0;
    for (let x = 0; x < width; x++) {
      const value = buffer[(row * width + x) * 4];
      if (value > 0) {
        lit++;
        if (x < centreX) left = Math.max(left, centreX - x);
        else right = Math.max(right, x - centreX);
      }
    }
    measured.push({ yNorm, row, extentPx: Math.max(left, right), lit, radius: Math.max(left, right) / height });
  }
  return { width, height, focusY, measured };
}
/** Render the same frozen scene with and without the tilt-shift pass and measure every row. */
function dofProbe() {
  const gl = renderer.getContext();
  renderer.getDrawingBufferSize(drawSize);
  const width = drawSize.x, height = drawSize.y;
  const read = () => {
    const buffer = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, buffer);
    return buffer;
  };
  renderFrame(false);
  const off = read();
  renderFrame(true);
  const on = read();
  const rows = new Array(height);
  const gradientOff = new Array(height);
  const gradientOn = new Array(height);
  for (let y = 0; y < height; y++) {
    let max = 0;
    let gOff = 0;
    let gOn = 0;
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        max = Math.max(max, Math.abs(off[at + channel] - on[at + channel]));
      }
      if (x > 0) {
        for (let channel = 0; channel < 3; channel++) {
          gOff += Math.abs(off[at + channel] - off[at - 4 + channel]);
          gOn += Math.abs(on[at + channel] - on[at - 4 + channel]);
        }
      }
    }
    rows[y] = max;
    gradientOff[y] = gOff;
    gradientOn[y] = gOn;
  }
  return { width, height, focusY, rows, gradientOff, gradientOn };
}
function animate(time) {
  if (contextLost || document.hidden || frozen) return;
  frameId = requestAnimationFrame(animate);
  const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
  previousTime = time;
  const beforeX = state.player.x, beforeZ = state.player.z;
  // The supplied pure logic returns its own records. Rendering reuses all GPU buffers,
  // vectors, colors, and meshes; there are no per-frame scene allocations.
  const stepRes = stepState(state, dt, cameraAzimuth);
  if (!state.reducedMotion) visualTime += dt;
  updateCamera();
  updatePaperPose();
  const dx = state.player.x - beforeX, dz = state.player.z - beforeZ;
  const moving = Math.abs(dx) + Math.abs(dz) > 0.00001;
  if (moving) {
    const facing = Math.atan2(-dx, -dz);
    const delta = Math.atan2(Math.sin(facing - traveler.rotation.y), Math.cos(facing - traveler.rotation.y));
    traveler.rotation.y += delta * (state.reducedMotion ? 1 : 1 - Math.exp(-dt * 12));
  }
  traveler.position.set(state.player.x, 0.01 + (!state.reducedMotion && moving ? Math.abs(Math.sin(visualTime * 12)) * 0.026 : 0), state.player.z);
  waterMaterial.uniforms.time.value = visualTime;
  if (!state.reducedMotion) {
    for (let i = 0; i < 40; i++) {
      const at = i * 3;
      dustPositions[at] = dustBase[at] + Math.sin(visualTime * 0.13 + i) * 0.22;
      dustPositions[at + 1] = dustBase[at + 1] + Math.sin(visualTime * 0.17 + i * 2) * 0.09;
      dustPositions[at + 2] = dustBase[at + 2] + Math.cos(visualTime * 0.11 + i) * 0.18;
    }
    dustGeometry.attributes.position.needsUpdate = true;
  }
  if (ripple.visible) {
    rippleAge += dt;
    if (rippleAge >= 1.3) ripple.visible = false;
    else if (!state.reducedMotion) {
      ripple.scale.setScalar(1 + rippleAge * 2.1);
      ripple.material.opacity = 0.46 * (1 - rippleAge / 1.3);
    }
  }
  panPoint.set(HERO_POS[0], 0.6, HERO_POS[1]).project(camera);
  const pan = THREE.MathUtils.clamp(panPoint.x, -0.8, 0.8);
  // The tilt-shift band follows the heron: the subject is always the sharp part of the miniature.
  const focusTarget = focusOverride ?? clampFocusY(panPoint.y * 0.5 + 0.5);
  focusY = state.reducedMotion ? focusTarget : focusY + (focusTarget - focusY) * (1 - Math.exp(-dt * 6));
  sc.updateFold(state.foldNorm, Math.abs(stepRes.foldVelocity) / 85, pan);
  if (stepRes.stepEvent) {
    panPoint.copy(traveler.position).project(camera);
    sc.playStep(stepRes.stepEvent.onBoardwalk, THREE.MathUtils.clamp(panPoint.x, -0.8, 0.8));
  }
  if (stepRes.bloomTriggered) {
    sc.playBloomChime(pan);
    feelEngine.feedback('small');
    announcement.textContent = 'A heron unfolds from the reeds.';
  }
  for (const event of state.foldEvents) {
    panPoint.set(event.x, 0.3, event.z).project(camera);
    sc.playFoldEvent({
      kind: event.kind,
      pitch: paperEventPitch(event.kind, event.x, event.z),
      pan: THREE.MathUtils.clamp(panPoint.x, -0.85, 0.85),
    });
  }
  readoutClock += dt;
  if (readoutClock >= 0.1) { updateReadout(); readoutClock = 0; }
  renderFrame(dofEnabled);
}
function resumeScene() {
  cancelAnimationFrame(frameId);
  resize();
  updatePaperPose();
  traveler.position.set(state.player.x, 0.01, state.player.z);
  renderFrame(dofEnabled);
  fallback.hidden = true;
  canvas.style.visibility = 'visible';
  stage.dataset.renderer = 'webgl';
  walkBtn.disabled = viewBtn.disabled = false;
  previousTime = 0;
  if (!frozen) frameId = requestAnimationFrame(animate);
}
document.addEventListener('visibilitychange', () => {
  clearKeys(state);
  if (document.hidden) {
    cancelAnimationFrame(frameId);
    sc.updateFold(state.foldNorm, 0, 0);
  } else if (assetsReady && !contextLost) resumeScene();
});
window.addEventListener('pagehide', e => {
  cancelAnimationFrame(frameId);
  sc.updateFold(state.foldNorm, 0, 0);
  if (!e.persisted) {
    sc.dispose(); audioEngine.dispose(); feelEngine.dispose();
    unsubscribeMotion(); cornerControls?.destroy(); renderer?.dispose();
  }
});
window.addEventListener('pageshow', e => { if (e.persisted && assetsReady && !contextLost) resumeScene(); });

async function init() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.03;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    buildDofPipeline();
    const tex = await loadTextures();
    buildScene(tex);
    resize();
    updatePaperPose();
    renderer.compile(scene, camera);
    assetsReady = true;
    if (!contextLost) resumeScene();
  } catch (error) {
    console.error('Saltmarsh could not open its 3D scene:', error);
    showFallback('The 3D view is unavailable. Enjoy this quiet paper study.');
  }
}
void init();
