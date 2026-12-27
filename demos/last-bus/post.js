// Drawn small and shown big, with only eight colours: six cold ones from night to snow, and two warm ones for the lantern. Between two colours the dots are laid in a fine checker.
import * as THREE from 'three';

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export const EIGHT = ['#0c1416', '#18282a', '#2c4442', '#4e6e66', '#86a898', '#d2e6d8', '#6e2c22', '#e0884a'];
export function eight(renderer) {
  const make = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const low = make({ depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const glow = [make(), make()];
  const scene = new THREE.Scene(); const cam = new THREE.Camera(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad); const u = (v = null) => ({ value: v });
  const uSize = u(new THREE.Vector2(1, 1));
  const shader = (frag, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 vU; uniform sampler2D uT; uniform vec2 uD;' + frag });
  const blur = shader('uniform float uFrom; void main() { vec3 c = vec3(0.); float k = 0.; for (int i = -6; i <= 6; i++) { float t = float(i) / 6.; float w = exp(-t * t * 2.5); vec3 s = texture2D(uT, vU + uD * t).rgb; if (uFrom >= 0.) s = max(s - uFrom, 0.); c += s * w; k += w; } gl_FragColor = vec4(c / k, 1.); }', { uT: u(), uD: u(new THREE.Vector2()), uFrom: u(0) });
  const C = EIGHT.map((h) => new THREE.Color(h)); const g = (c) => `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`;
  const lay = shader(`uniform sampler2D uG; uniform vec2 uSize; uniform float uFade;
    // Same 4x4 Bayer thresholds without a dynamically indexed fragment array.
    float bayer(vec2 p) {
      vec2 low = mod(floor(p), 2.);
      vec2 high = mod(floor(p * .5), 2.);
      return (8. * abs(low.x - low.y) + 4. * low.y + 2. * abs(high.x - high.y) + high.y + .5) / 16.;
    }
    vec3 P(int i) { ${C.slice(0, 6).map((c, i) => `if (i == ${i}) return ${g(c)};`).join(' ')} return ${g(C[5])}; }
    float Lc(int i) { ${[0.07, 0.15, 0.26, 0.42, 0.64, 0.90].map((l, i) => `if (i == ${i}) return ${l.toFixed(2)};`).join(' ')} return 1.; }
    vec3 Q(int i) { if (i == 0) return ${g(C[0])}; if (i == 1) return ${g(C[6])}; if (i == 2) return ${g(C[7])}; return ${g(C[5])}; }
    float Lw(int i) { if (i == 0) return .06; if (i == 1) return .20; if (i == 2) return .55; return 1.1; }
    void main() { vec2 px = floor(vU * uSize) + .5; vec2 uv = px / uSize; vec3 c = texture2D(uT, uv).rgb + texture2D(uG, uv).rgb * .8; c *= uFade; float l = dot(c, vec3(.3, .59, .11)); float d = bayer(px); bool warm = c.r - max(c.g, c.b) > .06 && c.r > .09;
      vec3 o = P(0);
      if (warm) { for (int i = 0; i < 3; i++) { float a = Lw(i); float b = Lw(i + 1); if (l >= a && l < b) o = clamp(((l - a) / (b - a) - .5) * 2.4 + .5, 0., 1.) > d ? Q(i + 1) : Q(i); } if (l >= Lw(3)) o = Q(3); }
      else { for (int i = 0; i < 5; i++) { float a = Lc(i); float b = Lc(i + 1); if (l >= a && l < b) o = clamp(((l - a) / (b - a) - .5) * 2.4 + .5, 0., 1.) > d ? P(i + 1) : P(i); } if (l >= Lc(5)) o = P(5); }
      gl_FragColor = vec4(o, 1.); }`, { uT: u(), uG: u(), uD: u(new THREE.Vector2()), uSize, uFade: u(1) });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return { fade: lay.uniforms.uFade, low,
    resize(w, h) { low.setSize(w, h); for (const t of glow) t.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); uSize.value.set(w, h); },
    draw(world, camera) {
      renderer.setRenderTarget(low); renderer.clear(); renderer.render(world, camera); const w = low.width; const h = low.height;
      blur.uniforms.uFrom.value = 0.55; blur.uniforms.uT.value = low.texture; blur.uniforms.uD.value.set(14 / w, 0); pass(blur, glow[0]); blur.uniforms.uFrom.value = 0; blur.uniforms.uT.value = glow[0].texture; blur.uniforms.uD.value.set(0, 14 / h); pass(blur, glow[1]);
      lay.uniforms.uT.value = low.texture; lay.uniforms.uG.value = glow[1].texture; pass(lay, null);
    } };
}
