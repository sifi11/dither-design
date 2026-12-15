// Theme plumbing: reading tokens from CSS and hearing when they change.
import { clearTiles } from './bayer.js';

const listeners = new Set();
let queued = false;

function emit() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    for (const fn of listeners) fn();
  });
}

let watching = false;
function watch() {
  if (watching || typeof document === 'undefined') return;
  watching = true;
  new MutationObserver(emit).observe(document.documentElement, {
    attributes: true,
    subtree: true,
    attributeFilter: ['data-palette', 'data-mode', 'data-dither'],
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', emit);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', emit);
  const watchRatio = () => {
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      'change',
      () => {
        clearTiles();
        emit();
        watchRatio();
      },
      { once: true },
    );
  };
  watchRatio();
}

/** Calls `fn` (batched to the next frame) whenever palette, mode, dithering or pixel ratio changes. */
export function onThemeChange(fn) {
  watch();
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

/** The resolved value of a colour role (e.g. 'accent', 'hairlineStrong') where `el` sits. */
export function color(el, role) {
  return getComputedStyle(el).getPropertyValue(`--dt-${kebab(role)}`).trim();
}

/** Dithering intensity (0..1) where `el` sits: --dt-dither, or 0 under [data-dither="off"]. */
export function ditherIntensity(el) {
  if (el.closest?.('[data-dither="off"]') || hostClosest(el, '[data-dither="off"]')) return 0;
  const v = parseFloat(getComputedStyle(el).getPropertyValue('--dt-dither'));
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
}

function hostClosest(el, sel) {
  let node = el;
  while (node) {
    const root = node.getRootNode?.();
    if (!root || !root.host) return null;
    node = root.host;
    const hit = node.closest(sel);
    if (hit) return hit;
  }
  return null;
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Parses '#rrggbb' or 'rgb(...)' into [r, g, b]. */
export function rgb(c) {
  if (c.startsWith('#')) {
    const n = parseInt(c.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = c.match(/[\d.]+/g) || [0, 0, 0];
  return m.slice(0, 3).map(Number);
}

export const lerpRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
export const css = ([r, g, b]) => `rgb(${r} ${g} ${b})`;

/** Sets palette/mode/dither on an element (default: <html>). */
export function setTheme({ palette, mode, dither } = {}, el = document.documentElement) {
  if (palette !== undefined) el.dataset.palette = palette;
  if (mode !== undefined) mode === 'system' ? delete el.dataset.mode : (el.dataset.mode = mode);
  if (dither !== undefined) {
    if (dither === false || dither === 0) el.dataset.dither = 'off';
    else {
      delete el.dataset.dither;
      if (typeof dither === 'number') el.style.setProperty('--dt-dither', dither);
    }
  }
  // Inline style changes are not observed; announce them.
  notifyThemeChange();
}

/** Tells components to re-read the theme, e.g. after changing --dt-dither inline. */
export function notifyThemeChange() {
  watch();
  emit();
}
