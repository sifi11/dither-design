// The expressive shape set: soft polygons in the spirit of Material 3's shape library.
//
// Every shape is a radius r(θ) sampled at the same angles, then fitted to the unit square. Sharing
// the sampling makes any two shapes morph into each other by interpolating point for point.

const SAMPLES = 180;
const TAU = Math.PI * 2;

/** Rounds corners by smoothing r(θ) with a circular moving average `width` samples wide. */
function smooth(r, width) {
  if (width < 1) return r;
  const out = new Float64Array(r.length);
  const n = r.length;
  const half = Math.floor(width);
  for (let i = 0; i < n; i++) {
    let s = 0;
    let wsum = 0;
    for (let k = -half; k <= half; k++) {
      const w = 1 - Math.abs(k) / (half + 1);
      s += r[(i + k + n) % n] * w;
      wsum += w;
    }
    out[i] = s / wsum;
  }
  return out;
}

const radial = (fn, round = 0, rotate = -90) => {
  const r = new Float64Array(SAMPLES);
  // Sample i is placed at angle (i / SAMPLES) * TAU - 90° (see points); fn's angle 0 lands at `rotate`.
  for (let i = 0; i < SAMPLES; i++) r[i] = fn((i / SAMPLES) * TAU - Math.PI / 2 - (rotate * Math.PI) / 180);
  return { r: smooth(r, round * SAMPLES * 0.06), rotate };
};

/** Scalloped and star shapes: `points` lobes between `inner` and 1; gamma < 1 fattens lobes, > 1 sharpens them. */
const star = (points, inner, gamma = 1, round = 0.2, rotate = -90) =>
  radial((a) => inner + (1 - inner) * Math.pow(0.5 + 0.5 * Math.cos(points * a), gamma), round, rotate);

/** Regular polygon with `sides`, rounded. */
const polygon = (sides, round, rotate = -90) =>
  radial((a) => {
    const seg = TAU / sides;
    const local = ((a % seg) + seg) % seg - seg / 2;
    return Math.cos(Math.PI / sides) / Math.cos(local);
  }, round, rotate);

/** Rectangle w x h (radius form), rounded. */
const rect = (w, h, round, rotate = 0) =>
  radial((a) => Math.min(w / Math.abs(Math.cos(a)) || Infinity, h / Math.abs(Math.sin(a)) || Infinity), round, rotate);

const DEFS = {
  circle: () => radial(() => 1),
  square: () => rect(1, 1, 0.75, 0),
  tile: () => rect(1, 1, 0.42, 0),
  cookie4: () => star(4, 0.72, 1, 0.3, 45),
  cookie6: () => star(6, 0.8, 1, 0.2),
  cookie9: () => star(9, 0.84, 1, 0.1),
  cookie12: () => star(12, 0.86, 1, 0.08),
  clover4: () => star(4, 0.36, 0.45, 0.25, 45),
  clover8: () => star(8, 0.62, 0.55, 0.12),
  sunny: () => star(8, 0.8, 2.6, 0.04),
  burst: () => star(12, 0.74, 3.5, 0.02),
  softBurst: () => star(10, 0.72, 1.8, 0.08),
  flower: () => star(6, 0.55, 0.7, 0.15),
  pentagon: () => polygon(5, 0.5),
  triangle: () => polygon(3, 0.55),
  gem: () => polygon(6, 0.5, 0),
  pill: () => rect(1, 0.62, 1.3, -45),
};

export const SHAPE_NAMES = Object.keys(DEFS);

/** The sequence the loading indicator cycles through. */
export const LOADING = ['softBurst', 'cookie9', 'pentagon', 'pill', 'sunny', 'cookie4', 'circle'];

/** The unmistakably shapely ones, for small marks such as section headers. */
export const MARKS = ['cookie9', 'clover4', 'sunny', 'flower', 'gem', 'cookie4', 'pentagon', 'softBurst', 'clover8'];

/** A varied set for decorating collections. */
export const ASSORTED = ['cookie9', 'clover4', 'square', 'sunny', 'circle', 'cookie4', 'flower', 'gem'];

const cache = new Map();

/** Points of a shape as [x0, y0, x1, y1, ...] in the unit square. */
export function points(name) {
  if (cache.has(name)) return cache.get(name);
  const def = DEFS[name];
  if (!def) throw new Error(`Unknown shape "${name}". Known: ${SHAPE_NAMES.join(', ')}`);
  const { r } = def();
  const pts = new Float64Array(SAMPLES * 2);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < SAMPLES; i++) {
    // Angles start at the top so all shapes line up for morphing.
    const a = (i / SAMPLES) * TAU - Math.PI / 2;
    const x = Math.cos(a) * r[i];
    const y = Math.sin(a) * r[i];
    pts[i * 2] = x;
    pts[i * 2 + 1] = y;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const scale = 1 / Math.max(maxX - minX, maxY - minY);
  const ox = (1 - (maxX - minX) * scale) / 2;
  const oy = (1 - (maxY - minY) * scale) / 2;
  for (let i = 0; i < SAMPLES; i++) {
    pts[i * 2] = (pts[i * 2] - minX) * scale + ox;
    pts[i * 2 + 1] = (pts[i * 2 + 1] - minY) * scale + oy;
  }
  cache.set(name, pts);
  return pts;
}

/** Points part-way (t in 0..1) between two shapes. */
export function morph(a, b, t, into = new Float64Array(SAMPLES * 2)) {
  const pa = typeof a === 'string' ? points(a) : a;
  const pb = typeof b === 'string' ? points(b) : b;
  const u = Math.min(1, Math.max(0, t));
  for (let i = 0; i < into.length; i++) into[i] = pa[i] + (pb[i] - pa[i]) * u;
  return into;
}

/** An SVG path for points scaled to `w` x `h` and turned `degrees` about the centre. */
export function pathD(pts, w = 1, h = w, degrees = 0) {
  const c = Math.cos((degrees * Math.PI) / 180);
  const s = Math.sin((degrees * Math.PI) / 180);
  let d = '';
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i] - 0.5;
    const y = pts[i + 1] - 0.5;
    const rx = (x * c - y * s + 0.5) * w;
    const ry = (x * s + y * c + 0.5) * h;
    d += (i ? 'L' : 'M') + rx.toFixed(2) + ' ' + ry.toFixed(2);
  }
  return d + 'Z';
}

/** Draws points into a 2D canvas context as a filled or stroked path. */
export function drawPath(ctx, pts, x, y, w, h, degrees = 0) {
  const c = Math.cos((degrees * Math.PI) / 180);
  const s = Math.sin((degrees * Math.PI) / 180);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const px = pts[i] - 0.5;
    const py = pts[i + 1] - 0.5;
    const rx = x + (px * c - py * s + 0.5) * w;
    const ry = y + (px * s + py * c + 0.5) * h;
    i ? ctx.lineTo(rx, ry) : ctx.moveTo(rx, ry);
  }
  ctx.closePath();
}

const maskCache = new Map();

/** A data URL of the shape as an SVG, for CSS `mask-image` (scales with the element). */
export function maskUrl(name, degrees = 0) {
  const k = name + degrees;
  if (!maskCache.has(k)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${pathD(points(name), 100, 100, degrees)}"/></svg>`;
    maskCache.set(k, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  }
  return maskCache.get(k);
}

function hash(key) {
  let h = 0;
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

/** A stable shape for `key`, so an item always gets the same mark. */
export const pickMark = (key) => MARKS[hash(key) % MARKS.length];
export const pickAssorted = (key) => ASSORTED[hash(key) % ASSORTED.length];
