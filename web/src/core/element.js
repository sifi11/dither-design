// The base every Dither element builds on: a shadow root with shared styles, theme callbacks, and
// small helpers for attributes, events and spring motion.
import { onThemeChange, reducedMotion } from './theme.js';

/** Styles every component's shadow root starts with. */
export const SHARED_CSS = /* css */ `
:host { -webkit-tap-highlight-color: transparent; box-sizing: border-box; }
*, *::before, *::after { box-sizing: border-box; }
[hidden], :host([hidden]) { display: none !important; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
button:disabled { cursor: default; }
:focus { outline: none; }
:focus-visible { outline: 2px solid var(--dt-accent); outline-offset: 2px; }

/* Material Symbols Rounded, when the page loads that font; the name is the ligature. */
.icon {
  font-family: 'Material Symbols Rounded';
  font-weight: normal; font-style: normal; font-size: var(--_icon, 20px);
  line-height: 1; letter-spacing: normal; text-transform: none; white-space: nowrap; direction: ltr;
  display: inline-flex; align-items: center; justify-content: center;
  width: 1em; height: 1em; overflow: hidden; flex: none; user-select: none;
  font-feature-settings: 'liga'; -webkit-font-smoothing: antialiased;
  font-variation-settings: 'FILL' var(--_fill, 0), 'wght' 450, 'GRAD' 0, 'opsz' 24;
}
svg.glyph { width: var(--_icon, 20px); height: var(--_icon, 20px); flex: none; }

/* Press and focus feedback: a flat tint of the content colour. Arrives at once, lets go softly. No ripple. */
.state { position: relative; isolation: isolate; }
.state::after {
  content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  background: currentColor; opacity: 0;
  transition: opacity var(--dt-state-release-ms) ease-out;
}
.state:active:not(:disabled)::after { opacity: var(--dt-state-pressed); transition: none; }
.state:focus-visible::after { opacity: var(--dt-state-focused); }

/* Springy press: the element gives a little under the finger. */
.press { transition: transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy); }
.press:active:not(:disabled) { transform: scale(var(--_press, 0.97)); }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }
  .press:active:not(:disabled) { transform: none; }
}
`;

let sharedSheet;
const sheets = new WeakMap();

function sheet(text) {
  const s = new CSSStyleSheet();
  s.replaceSync(text);
  return s;
}

export class DtElement extends HTMLElement {
  /** Component CSS, added after the shared styles. */
  static styles = '';
  static delegatesFocus = false;

  constructor() {
    super();
    this.attachShadow({ mode: 'open', delegatesFocus: this.constructor.delegatesFocus });
    sharedSheet ??= sheet(SHARED_CSS);
    let own = sheets.get(this.constructor);
    if (!own) sheets.set(this.constructor, (own = sheet(this.constructor.styles)));
    this.shadowRoot.adoptedStyleSheets = [sharedSheet, own];
  }

  connectedCallback() {
    if (!this._built) {
      this._built = true;
      this.render();
    }
    this._unwatch = onThemeChange(() => this.themeChanged());
    this.connected();
  }

  disconnectedCallback() {
    this._unwatch?.();
    this.disconnected();
  }

  attributeChangedCallback(name, old, value) {
    if (this._built && old !== value) this.update(name);
  }

  /** Builds the shadow DOM once. */
  render() {}
  /** An observed attribute changed after render. */
  update() {}
  /** Palette, mode, dither intensity or pixel ratio changed. */
  themeChanged() {}
  connected() {}
  disconnected() {}

  $(sel) {
    return this.shadowRoot.querySelector(sel);
  }

  bool(name) {
    return this.hasAttribute(name);
  }

  num(name, fallback) {
    const v = parseFloat(this.getAttribute(name));
    return Number.isFinite(v) ? v : fallback;
  }

  emit(type, detail) {
    return this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable: true }));
  }

  /** A rAF loop that runs while `fn` returns true; cancelled on disconnect or by calling the result. */
  loop(fn) {
    let id;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!this.isConnected || fn(dt, now) === false) return;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }
}

/** Escapes text for HTML. */
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** An icon: a Material Symbols ligature span, or a built-in SVG glyph for the few the system draws itself. */
export function icon(name, cls = 'icon') {
  if (!name) return '';
  if (GLYPHS[name]) return `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[name]}</svg>`;
  return `<span class="${cls}" aria-hidden="true">${esc(name)}</span>`;
}

export const GLYPHS = {
  'dt-check': '<path d="M5.5 12.5l4.2 4.2L18.5 7.8"/>',
  'dt-close': '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  'dt-plus': '<path d="M12 5.5v13M5.5 12h13"/>',
};

/**
 * A damped spring for values JS has to drive (positions that also depend on layout).
 * `spec` is a token spring: { dampingRatio, stiffness }.
 */
export class Spring {
  constructor(value, spec) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.spec = spec;
  }

  /** Advances by dt seconds; returns true while still moving. */
  step(dt) {
    if (reducedMotion()) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    const { dampingRatio: z, stiffness: k } = this.spec;
    const c = 2 * z * Math.sqrt(k);
    // Semi-implicit Euler in small substeps stays stable for stiff springs.
    const steps = Math.ceil(dt / 0.004);
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const a = -k * (this.value - this.target) - c * this.velocity;
      this.velocity += a * h;
      this.value += this.velocity * h;
    }
    const moving = Math.abs(this.velocity) > 0.001 || Math.abs(this.value - this.target) > 0.001;
    if (!moving) {
      this.value = this.target;
      this.velocity = 0;
    }
    return moving;
  }
}

/** Light haptic tick where the platform offers one. */
export function tick() {
  try {
    navigator.vibrate?.(8);
  } catch {}
}
