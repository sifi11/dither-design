// Ordered (Bayer) dithering primitives shared by every effect in the system.
//
// Effects are drawn as *masks*: tiles whose opaque cells let a colour through. Because the colour
// comes from CSS (`background: var(--dt-bg)`), one tile serves every palette and mode, and the
// pattern stays crisp: cells are whole device pixels, and tiles are rendered at the device ratio.

const N = 8;

function build(n) {
  let size = 1;
  let m = [0];
  while (size < n) {
    const s2 = size * 2;
    const next = new Array(s2 * s2);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = m[y * size + x] * 4;
        next[y * s2 + x] = v;
        next[y * s2 + x + size] = v + 2;
        next[(y + size) * s2 + x] = v + 3;
        next[(y + size) * s2 + x + size] = v + 1;
      }
    }
    m = next;
    size = s2;
  }
  return Int8Array.from(m);
}

/** The 8x8 Bayer index matrix, values 0..63. */
export const MATRIX = build(N);

/** Threshold in (0, 1) for the cell at x, y. */
export const threshold = (x, y) => (MATRIX[(y & 7) * 8 + (x & 7)] + 0.5) / 64;

/** Device pixels per CSS pixel, at least 1. */
export const dpr = () => Math.max(1, window.devicePixelRatio || 1);

/** A cell size in CSS px snapped so it covers a whole number of device pixels. */
export function cellPx(cssCell) {
  return Math.max(1, Math.round(cssCell * dpr()));
}

const cache = new Map();

/**
 * Renders a tile of `w` x `h` cells, each `cell` device pixels, opaque where `on(x, y)`.
 * Returns { url, width, height } with width/height in CSS px.
 */
export function tile(key, w, h, cssCell, on, color = '#fff') {
  const cell = cellPx(cssCell);
  const k = `${key}|${cell}|${color}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = w * cell;
  canvas.height = h * cell;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) ctx.fillRect(x * cell, y * cell, cell, cell);
  const r = dpr();
  const out = { url: canvas.toDataURL('image/png'), width: canvas.width / r, height: canvas.height / r };
  cache.set(k, out);
  return out;
}

/** A repeating 8x8 tile with roughly `density` (0..1) of its cells on. */
export function densityTile(density, cssCell = 1.5) {
  const level = Math.round(Math.min(1, Math.max(0, density)) * 64);
  return tile(`d${level}`, 8, 8, cssCell, (x, y) => threshold(x, y) < level / 64);
}

/**
 * A fade that is solid at `edge` ('top' | 'bottom' | 'left' | 'right') and dissolves away from it
 * over `length` CSS px. Repeats along the edge.
 */
export function rampTile(edge, length, cssCell = 1.5, curve = 1.35) {
  const n = Math.max(2, Math.min(256, Math.round(length / (cellPx(cssCell) / dpr()))));
  const vertical = edge === 'top' || edge === 'bottom';
  const reversed = edge === 'bottom' || edge === 'right';
  return tile(`r${edge}${n}`, vertical ? 8 : n, vertical ? n : 8, cssCell, (x, y) => {
    const i = vertical ? y : x;
    const t = (reversed ? n - 1 - i : i) / (n - 1);
    return threshold(x, y) < Math.pow(1 - t, curve);
  });
}

export const SHIMMER_CELLS = 128;

/** A horizontally repeating density wave, for loading placeholders. */
export function shimmerTile(cssCell = 1.5, floor = 0.07, peak = 0.42, width = 0.22) {
  return tile(`s${floor}${peak}${width}`, SHIMMER_CELLS, 8, cssCell, (x, y) => {
    const t = x / SHIMMER_CELLS;
    const d = Math.max(0, 1 - ((t - 0.5) / width) ** 2);
    return threshold(x, y) < floor + peak * d * d;
  });
}

/** CSS declarations that apply `t` as a mask. `repeat` is a mask-repeat value. */
export function maskCss(t, repeat = 'repeat', position = '0 0') {
  const v = `url("${t.url}")`;
  const s = `${t.width}px ${t.height}px`;
  return `-webkit-mask-image:${v};mask-image:${v};-webkit-mask-size:${s};mask-size:${s};-webkit-mask-repeat:${repeat};mask-repeat:${repeat};-webkit-mask-position:${position};mask-position:${position};`;
}

/** Same as maskCss but as a style object for element.style. */
export function applyMask(el, t, repeat = 'repeat', position = '0 0') {
  const v = `url("${t.url}")`;
  const s = `${t.width}px ${t.height}px`;
  for (const p of ['', '-webkit-']) {
    el.style.setProperty(`${p}mask-image`, v);
    el.style.setProperty(`${p}mask-size`, s);
    el.style.setProperty(`${p}mask-repeat`, repeat);
    el.style.setProperty(`${p}mask-position`, position);
  }
}

/** Forget rendered tiles (the device pixel ratio changed). */
export function clearTiles() {
  cache.clear();
}

/**
 * Quantizes a brightness field into `tones` using the matrix. `field(x, y)` returns 0..n-1 + 1
 * range values; result is the tone index for each cell. Used for illustrations and backdrops.
 */
export function quantize(v, x, y, levels) {
  return Math.max(0, Math.min(levels - 1, Math.floor(v + threshold(x, y))));
}
