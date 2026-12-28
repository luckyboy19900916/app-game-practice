/**
 * X28 Mastercraft — Shared Entry Gate
 *
 * Web Audio cannot start without a user gesture. Shipping the sound button switched OFF
 * makes every demo silent by default and hides the fact that sound exists at all.
 * The honest form is one deliberate entry gesture, after which the demo owns the scene.
 */

const STYLE_ID = 'x28-entry-gate-style';

const CSS = `
.x28-entry-gate{
  position:fixed;inset:0;z-index:9000;display:grid;place-items:center;cursor:pointer;
  -webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;
  color:var(--gate-ink,#f4efe3);
  background:radial-gradient(118% 88% at 50% 44%,var(--gate-veil-0,rgba(10,16,20,.22)) 0%,var(--gate-veil-1,rgba(8,13,17,.66)) 58%,var(--gate-veil-2,rgba(4,8,11,.9)) 100%);
  -webkit-backdrop-filter:blur(9px) saturate(1.04);backdrop-filter:blur(9px) saturate(1.04);
  transition:opacity .62s cubic-bezier(.22,.61,.36,1),-webkit-backdrop-filter .62s ease,backdrop-filter .62s ease;
  animation:x28-gate-in .9s cubic-bezier(.22,.61,.36,1) both;
}
.x28-entry-gate[data-state="leaving"]{opacity:0;pointer-events:none;-webkit-backdrop-filter:blur(0);backdrop-filter:blur(0);}
.x28-entry-gate[data-reduced-motion="true"]{animation:none;-webkit-backdrop-filter:none;backdrop-filter:none;transition:none;}
.x28-entry-gate__body{display:grid;justify-items:center;gap:22px;padding:32px;text-align:center;}
.x28-entry-gate__ring{position:relative;width:74px;height:74px;display:grid;place-items:center;}
.x28-entry-gate__ring::before,.x28-entry-gate__ring::after{
  content:"";position:absolute;inset:0;border-radius:50%;border:1px solid currentColor;opacity:.34;
  animation:x28-gate-breathe 3.4s ease-in-out infinite;
}
.x28-entry-gate__ring::after{inset:-11px;opacity:.16;animation-delay:-1.7s;}
.x28-entry-gate[data-reduced-motion="true"] .x28-entry-gate__ring::before,
.x28-entry-gate[data-reduced-motion="true"] .x28-entry-gate__ring::after{animation:none;}
.x28-entry-gate__glyph{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.35;stroke-linecap:round;stroke-linejoin:round;opacity:.9;}
.x28-entry-gate__label{
  margin:0;font:500 22px/1.2 var(--gate-display,"Songti SC","Noto Serif SC",Georgia,serif);letter-spacing:.34em;text-indent:.34em;
}
.x28-entry-gate__hint{
  margin:0;font:400 12.5px/1.6 var(--gate-text,-apple-system,"PingFang SC","Helvetica Neue",sans-serif);
  letter-spacing:.16em;text-indent:.16em;opacity:.62;
}
.x28-entry-gate:focus-visible{outline:none;}
.x28-entry-gate:focus-visible .x28-entry-gate__ring::before{opacity:.9;border-width:1.5px;}
@keyframes x28-gate-in{from{opacity:0;}to{opacity:1;}}
@keyframes x28-gate-breathe{0%,100%{transform:scale(1);opacity:.34;}50%{transform:scale(1.06);opacity:.2;}}
@media (prefers-reduced-motion:reduce){
  .x28-entry-gate{animation:none;transition:none;-webkit-backdrop-filter:none;backdrop-filter:none;}
  .x28-entry-gate__ring::before,.x28-entry-gate__ring::after{animation:none;}
}
`;

const GLYPH =
  '<svg class="x28-entry-gate__glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.6h3.1L11.5 6v12l-4.4-3.6H4z"/><path d="M15.2 9.3a3.9 3.9 0 0 1 0 5.4"/><path d="M18 6.8a7.3 7.3 0 0 1 0 10.4"/></svg>';

const THEMES = Object.freeze({
  dark: {
    '--gate-ink': '#f4efe3',
    '--gate-veil-0': 'rgba(10,16,20,.22)',
    '--gate-veil-1': 'rgba(8,13,17,.66)',
    '--gate-veil-2': 'rgba(4,8,11,.9)',
  },
  light: {
    '--gate-ink': '#2b2620',
    '--gate-veil-0': 'rgba(246,242,231,.34)',
    '--gate-veil-1': 'rgba(241,235,221,.74)',
    '--gate-veil-2': 'rgba(233,225,207,.93)',
  },
});

/**
 * Mount a one-shot entry veil. The first pointer/key gesture unlocks audio and dissolves it.
 * Returns null when there is no document (Node verification) or when disabled via `enabled: false`.
 */
export function createEntryGate(options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc || !doc.body || options.enabled === false) return null;

  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    doc.head.appendChild(style);
  }

  const isReducedMotion = () => Boolean(options.isReducedMotion?.());
  const gate = doc.createElement('div');
  gate.className = 'x28-entry-gate';
  gate.setAttribute('role', 'button');
  gate.setAttribute('tabindex', '0');
  gate.setAttribute('aria-label', options.ariaLabel || '进入并开启声音');
  gate.dataset.reducedMotion = String(isReducedMotion());
  gate.dataset.theme = options.theme === 'light' ? 'light' : 'dark';
  for (const [property, value] of Object.entries(THEMES[gate.dataset.theme])) {
    gate.style.setProperty(property, value);
  }

  const body = doc.createElement('div');
  body.className = 'x28-entry-gate__body';
  body.innerHTML =
    `<span class="x28-entry-gate__ring">${GLYPH}</span>` +
    `<p class="x28-entry-gate__label">${options.label || '进入'}</p>` +
    `<p class="x28-entry-gate__hint">${options.hint || '点击任意处 · 开启声音'}</p>`;
  gate.appendChild(body);
  doc.body.appendChild(gate);

  let entered = false;
  let removed = false;
  let fallbackTimer = null;

  function detach() {
    if (removed) return;
    removed = true;
    if (fallbackTimer !== null) clearTimeout(fallbackTimer);
    gate.removeEventListener('pointerdown', enter);
    gate.removeEventListener('click', enter);
    gate.removeEventListener('keydown', onKey);
    gate.remove();
    if (typeof options.onEnter === 'function') options.onEnter();
  }

  function enter() {
    if (entered) return;
    entered = true;
    if (options.audioEngine) options.audioEngine.unlock();
    if (isReducedMotion()) {
      detach();
      return;
    }
    gate.dataset.state = 'leaving';
    gate.addEventListener('transitionend', detach, { once: true });
    fallbackTimer = setTimeout(detach, 720);
  }

  function onKey(event) {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      enter();
    }
  }

  gate.addEventListener('pointerdown', enter);
  gate.addEventListener('click', enter);
  gate.addEventListener('keydown', onKey);
  gate.focus?.({ preventScroll: true });

  return {
    element: gate,
    isEntered: () => entered,
    enter,
    destroy: detach,
  };
}
