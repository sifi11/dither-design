import { DtElement } from '../core/element.js';
import { threshold, densityTile, rampTile, applyMask, dpr, cellPx } from '../core/bayer.js';
import { ditherIntensity, reducedMotion, color, rgb, lerpRgb, css } from '../core/theme.js';
import { points, pathD } from '../core/shapes.js';
import { tokens } from '../tokens.js';

const D = tokens.dither;

// ------------------------------------------------------------------ illustrations

const GRID = 72;
const hypot = Math.hypot;

function segment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return hypot(px - ax - t * dx, py - ay - t * dy);
}

/** Brightness fields in -1..1 space, thresholded against the Bayer matrix into two tones. */
export const ILLUSTRATIONS = {
  disc(x, y) {
    const r = hypot(x, y);
    if (r > 0.97 || r < 0.055) return 0;
    const angle = Math.atan2(y, x);
    if (r < 0.31) return 0.92 - 0.3 * ((x + y + 0.62) / 1.24);
    if (r < 0.35) return 0.04;
    if (r > 0.94) return 0.62;
    const sheen = Math.abs(Math.cos(angle + 0.85)) ** 9;
    const groove = 0.5 + 0.5 * Math.sin(r * 74);
    return 0.14 + 0.07 * groove + 0.62 * sheen * (0.75 + 0.25 * groove);
  },
  search(x, y) {
    const cx = x + 0.17, cy = y + 0.17;
    const r = hypot(cx, cy);
    if (r >= 0.5 && r <= 0.63) return 0.55 + 0.45 * Math.min(1, Math.max(0, (-cx - cy) / 0.9 + 0.5));
    if (r < 0.5) return Math.max(0.02, 0.04 + 0.42 * ((cx + cy + 0.7) / 1.4));
    const d = segment(x, y, 0.29, 0.29, 0.76, 0.76);
    return d < 0.1 ? 0.85 - d * 3.5 : 0;
  },
  wave(x, y) {
    const H = [0.12, 0.2, 0.36, 0.28, 0.55, 0.82, 0.62, 0.4, 0.7, 0.5, 0.3, 0.44, 0.22, 0.12];
    const t = ((x + 0.95) / 1.9) * H.length;
    if (t < 0 || t >= H.length) return 0;
    const i = Math.floor(t);
    if (t - i > 0.62) return 0;
    const h = H[i] * 0.85;
    return Math.abs(y) > h ? 0 : 0.95 - 0.75 * (Math.abs(y) / h);
  },
  signal(x, y) {
    const oy = y - 0.55;
    const r = hypot(x, oy);
    const slash = segment(x, y, -0.7, -0.62, 0.7, 0.74);
    if (slash < 0.05) return 0.95;
    if (slash < 0.13) return 0;
    if (r < 0.13) return 0.9;
    const a = Math.atan2(oy, x);
    if (a > -Math.PI * 0.2 || a < -Math.PI * 0.8) return 0;
    if (r >= 0.31 && r <= 0.45) return 0.72;
    if (r >= 0.62 && r <= 0.76) return 0.46;
    if (r >= 0.93 && r <= 1.07) return 0.24;
    return 0;
  },
  stack(x, y) {
    const box = (cx, cy, half) => {
      const qx = Math.abs(x - cx) - half + 0.1, qy = Math.abs(y - cy) - half + 0.1;
      return hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 0.1;
    };
    const front = box(-0.18, 0.18, 0.55);
    if (front < 0) return front > -0.05 ? 0.9 : 0.28 + 0.5 * Math.min(1, Math.max(0, (x - y + 1.1) / 2));
    if (front < 0.07) return 0;
    const middle = box(0.03, -0.03, 0.55);
    if (middle < 0) return middle > -0.05 ? 0.6 : 0.24;
    if (middle < 0.07) return 0;
    const back = box(0.24, -0.24, 0.55);
    if (back < 0) return back > -0.05 ? 0.36 : 0.1;
    return 0;
  },
  download(x, y) {
    const shaft = Math.abs(x) < 0.14 && y > -0.85 && y < 0.12;
    const head = y >= 0 && y <= 0.46 && Math.abs(x) < 0.46 - y;
    if (shaft || head) return 0.25 + 0.7 * ((y + 0.85) / 1.31);
    const tray = (y >= 0.64 && y <= 0.78 && Math.abs(x) < 0.72) || (y >= 0.36 && y <= 0.78 && Math.abs(x) >= 0.58 && Math.abs(x) <= 0.72);
    return tray ? 0.55 : 0;
  },
  inbox(x, y) {
    const inTray = Math.abs(x) < 0.8 && y > -0.1 && y < 0.62;
    const lip = y > 0.08 && y < 0.24 && Math.abs(x) > 0.3;
    if (inTray && !(y < 0.08 && Math.abs(x) < 0.68) ) return lip ? 0.3 : 0.62 - 0.3 * ((y + 0.1) / 0.72);
    const card = Math.abs(x) < 0.5 && y > -0.72 && y < 0.04;
    if (card) return Math.abs(x) > 0.44 || y < -0.66 ? 0.9 : 0.12 + (Math.abs(Math.sin(y * 24)) > 0.85 && Math.abs(x) < 0.32 ? 0.6 : 0);
    return 0;
  },
};

/**
 * <dt-illustration> Procedural 1-bit artwork in two tones of the palette, which develops in Bayer
 * order when it appears. Attributes: kind (disc | search | wave | signal | stack | download | inbox), size (px, default 132).
 * Custom fields: `el.field = (x, y) => 0..1` with x, y in -1..1.
 */
export class DtIllustration extends DtElement {
  static observedAttributes = ['kind', 'size'];
  static styles = `:host { display: inline-block; line-height: 0; } canvas { display: block; image-rendering: pixelated; }`;

  render() {
    this.setAttribute('role', 'img');
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', '');
    this.shadowRoot.innerHTML = '<canvas></canvas>';
    this._canvas = this.$('canvas');
    this.update();
  }

  set field(fn) {
    this._field = fn;
    if (this._built) this.update();
  }

  update() {
    this._paint();
    this.develop();
  }

  themeChanged() {
    this._paint();
    this._draw(this._progress ?? 1);
  }

  _paint() {
    const size = this.num('size', 132);
    const cell = Math.max(1, Math.round((size * dpr()) / GRID));
    const side = GRID * cell;
    const field = this._field || ILLUSTRATIONS[this.getAttribute('kind')] || ILLUSTRATIONS.disc;
    const off = document.createElement('canvas');
    off.width = off.height = side;
    const ctx = off.getContext('2d');
    const dim = color(this, 'hairlineStrong');
    const bright = color(this, 'textSecondary');
    const accent = color(this, 'accent');
    const dithered = ditherIntensity(this) > 0;
    const disc = this.getAttribute('kind') === 'disc' || !this.getAttribute('kind');
    for (let cy = 0; cy < GRID; cy++) {
      for (let cx = 0; cx < GRID; cx++) {
        const x = ((cx + 0.5) / GRID) * 2 - 1;
        const y = ((cy + 0.5) / GRID) * 2 - 1;
        const v = field(x, y);
        if (v <= 0) continue;
        const tinted = disc && hypot(x, y) < 0.33;
        let c;
        if (dithered) {
          const level = Math.floor(v * 2 + threshold(cx, cy));
          if (level === 0) continue;
          c = level === 1 ? dim : tinted ? accent : bright;
        } else {
          // Dithering off: flat tones of the same shape.
          if (v < 0.2) continue;
          c = v < 0.6 ? dim : tinted ? accent : bright;
        }
        ctx.fillStyle = c;
        ctx.fillRect(cx * cell, cy * cell, cell, cell);
      }
    }
    this._image = off;
    this._canvas.width = this._canvas.height = side;
    this._canvas.style.width = this._canvas.style.height = `${side / dpr()}px`;
  }

  /** Replays the develop animation. */
  develop() {
    this._dev?.();
    if (reducedMotion() || ditherIntensity(this) === 0) return this._draw(1);
    const start = performance.now();
    this._dev = this.loop((_, now) => {
      const p = Math.min(1, (now - start) / tokens.durations.develop);
      this._draw(p);
      return p < 1;
    });
  }

  _draw(p) {
    this._progress = p;
    const ctx = this._canvas.getContext('2d');
    ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
    ctx.drawImage(this._image, 0, 0);
    if (p >= 1) return;
    const cell = cellPx(D.cell.coarse);
    for (let y = 0, cy = 0; y < this._canvas.height; y += cell, cy++)
      for (let x = 0, cx = 0; x < this._canvas.width; x += cell, cx++) if (threshold(cx, cy) > p) ctx.clearRect(x, y, cell, cell);
  }
}

// ------------------------------------------------------------------ reveal

/**
 * <dt-reveal> Develops its content in Bayer order: cells appear in the dither matrix's sequence,
 * the way a 1-bit image builds up. A plain fade when dithering or motion is off.
 *
 * Attributes: duration (ms, default 520), auto (play when connected).
 * Methods: play(), swap(fn) — runs fn (change the content), then plays.
 */
export class DtReveal extends DtElement {
  static styles = `:host { display: block; } :host([inline]) { display: inline-block; }`;

  render() {
    this.shadowRoot.innerHTML = '<slot></slot>';
  }

  connected() {
    if (this.bool('auto')) this.play();
  }

  swap(fn) {
    fn?.();
    return this.play();
  }

  play() {
    this._stop?.();
    const duration = this.num('duration', tokens.durations.swap);
    const dithered = ditherIntensity(this) > 0 && !reducedMotion();
    const start = performance.now() + 60;
    return new Promise((resolve) => {
      const apply = (p) => {
        if (p >= 1) {
          for (const k of ['mask-image', '-webkit-mask-image', 'opacity']) this.style.removeProperty(k);
          return;
        }
        if (dithered) {
          // 64 matrix levels: each step lets the next cells of every 8x8 block through.
          const level = Math.floor(p * 64) / 64;
          applyMask(this, densityTile(level, D.cell.coarse));
          if (level === 0) this.style.setProperty('opacity', '0');
          else this.style.removeProperty('opacity');
        } else this.style.opacity = p;
      };
      apply(0);
      this._stop = this.loop((_, now) => {
        const p = Math.max(0, Math.min(1, (now - start) / duration));
        apply(p);
        if (p >= 1) resolve();
        return p < 1;
      });
    });
  }
}

// ------------------------------------------------------------------ backdrop

function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

function fromHsl([h, s, l]) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

/**
 * <dt-backdrop> A picture blown up and reduced to three palette tones with ordered dithering,
 * drifting slowly in whole cells. Behind a now-playing screen or a hero.
 *
 * Attributes: src (an image; needs CORS if cross-origin), seed (synthetic soft shapes when there is no src),
 * drifting. Fill it with CSS (it is display: block; position it yourself).
 */
export class DtBackdrop extends DtElement {
  static observedAttributes = ['src', 'seed', 'drifting'];
  static styles = `:host { display: block; position: relative; overflow: hidden; background: var(--dt-bg); } canvas { position: absolute; image-rendering: pixelated; }`;

  render() {
    this.setAttribute('aria-hidden', 'true');
    this.shadowRoot.innerHTML = '<canvas></canvas>';
    this._canvas = this.$('canvas');
    this._time = 11;
    new ResizeObserver(() => this._build()).observe(this);
    this.update('src');
  }

  async update(name) {
    if (name === 'src' || name === 'seed') {
      this._sample = await this._load();
      this._build();
    }
    this._run();
  }

  themeChanged() {
    this._build();
  }

  connected() {
    this._run();
  }

  disconnected() {
    this._stop?.();
    this._stop = null;
  }

  async _load() {
    const SIZE = 48;
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const src = this.getAttribute('src');
    let hue = null;
    if (src) {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = src;
        await img.decode();
        // SVGs without width/height report 0; draw those as a 300px square.
        const iw = img.naturalWidth || 300, ih = img.naturalHeight || 300;
        const side = Math.min(iw, ih);
        const sx = (iw - side) / 2, sy = (ih - side) / 2;
        // Downscale in two steps so the result reads as blurred without a blur pass.
        const tiny = document.createElement('canvas');
        tiny.width = tiny.height = 16;
        tiny.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, 16, 16);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(tiny, 0, 0, SIZE, SIZE);
        ctx.globalAlpha = 110 / 255;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);
        ctx.globalAlpha = 1;
        // The most colourful of the averaged cells gives the hue.
        const px = tiny.getContext('2d').getImageData(0, 0, 16, 16).data;
        let best = -1;
        for (let i = 0; i < px.length; i += 4) {
          const [, s, l] = hsl([px[i], px[i + 1], px[i + 2]]);
          const score = s * (1 - Math.abs(l - 0.5) * 1.6);
          if (score > best) {
            best = score;
            hue = [px[i], px[i + 1], px[i + 2]];
          }
        }
      } catch {
        hue = null;
      }
    }
    const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
    const luma = new Float32Array(SIZE * SIZE);
    if (src && hue) {
      for (let i = 0; i < luma.length; i++) luma[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
    } else {
      // Deterministic soft shapes for things without usable artwork.
      let h = 0;
      for (const ch of this.getAttribute('seed') || 'dither') h = (h * 31 + ch.charCodeAt(0)) | 0;
      const next = () => ((h = (Math.imul(h, 1103515245) + 12345) | 0), ((h >>> 16) & 0x7fff) / 32767);
      const blobs = Array.from({ length: 3 }, () => [next() * SIZE, next() * SIZE, SIZE * (0.3 + next() * 0.45)]);
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          let v = 0.08;
          for (const [bx, by, br] of blobs) {
            const d = hypot(x - bx, y - by) / br;
            if (d < 1) v += (1 - d) * (1 - d) * 0.9;
          }
          luma[y * SIZE + x] = Math.min(1, v);
        }
    }
    return { size: SIZE, luma, hue };
  }

  _tones() {
    const bg = rgb(color(this, 'bg'));
    const dark = (bg[0] + bg[1] + bg[2]) / 3 < 128;
    const slate = dark ? lerpRgb(rgb(color(this, 'surface')), rgb(color(this, 'raised')), 0.6) : rgb(color(this, 'high'));
    let tint;
    if (this._sample?.hue) {
      // The artwork hue flattened to a quiet tone that sits well in the palette.
      const [h, s] = hsl(this._sample.hue);
      tint = fromHsl([h, Math.min(0.26, s * 0.55), dark ? 0.23 : 0.78]);
    } else tint = rgb(color(this, 'hairlineStrong'));
    return [bg, lerpRgb(slate, tint, 0.35), tint];
  }

  _build() {
    const s = this._sample;
    if (!s || !this.clientWidth) return;
    const intensity = ditherIntensity(this);
    const tones = this._tones();
    const cssCell = D.cell.backdrop;
    this._cell = cssCell;
    const margin = 12;
    const cols = Math.ceil(this.clientWidth / cssCell) + margin * 2;
    const rows = Math.ceil(this.clientHeight / cssCell) + margin * 2;
    this._margin = margin;
    const c = this._canvas;
    c.width = cols;
    c.height = rows;
    c.style.width = `${cols * cssCell}px`;
    c.style.height = `${rows * cssCell}px`;
    const ctx = c.getContext('2d');
    if (intensity <= 0) {
      ctx.fillStyle = css(lerpRgb(tones[0], tones[2], 0.22));
      ctx.fillRect(0, 0, cols, rows);
      this._place();
      return;
    }
    const img = ctx.createImageData(cols, rows);
    const { size, luma } = s;
    const sample = (x, y) => {
      const cx = Math.min(size - 1.001, Math.max(0, x)), cy = Math.min(size - 1.001, Math.max(0, y));
      const x0 = cx | 0, y0 = cy | 0, fx = cx - x0, fy = cy - y0;
      const top = luma[y0 * size + x0] * (1 - fx) + luma[y0 * size + x0 + 1] * fx;
      const bottom = luma[(y0 + 1) * size + x0] * (1 - fx) + luma[(y0 + 1) * size + x0 + 1] * fx;
      return top * (1 - fy) + bottom * fy;
    };
    const smooth = (a, b, v) => {
      const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const cover = Math.max(cols / size, rows / size) * 1.2;
    const mix = 0.35 + 0.65 * intensity;
    for (let y = 0; y < rows; y++) {
      const fall = 1 - smooth(0.12, 0.86, y / rows);
      for (let x = 0; x < cols; x++) {
        const lum = smooth(0.04, 0.82, sample((x - cols * 0.5) / cover + size * 0.5, (y - rows * 0.38) / cover + size * 0.5));
        const v = (0.16 + lum * 0.92) * fall * 1.75;
        const tone = tones[Math.min(2, Math.max(0, Math.floor(v + threshold(x, y))))];
        const out = lerpRgb(tones[0], tone, mix);
        const i = (y * cols + x) * 4;
        img.data[i] = out[0];
        img.data[i + 1] = out[1];
        img.data[i + 2] = out[2];
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    this._place();
  }

  _place() {
    const t = this._time;
    const m = this._margin ?? 12;
    // Drift in whole cells so the pattern stays crisp.
    const dx = Math.round(Math.sin(t * 0.13) * m * 0.9);
    const dy = Math.round(Math.cos(t * 0.089) * m * 0.9);
    this._canvas.style.left = `${(dx - m) * this._cell}px`;
    this._canvas.style.top = `${(dy - m) * this._cell}px`;
  }

  _run() {
    const on = this.bool('drifting') && !reducedMotion() && this.isConnected;
    if (!on) {
      this._stop?.();
      this._stop = null;
      return;
    }
    if (this._stop) return;
    let acc = 0;
    this._stop = this.loop((dt) => {
      // ~20 fps is plenty for slow drift, and kinder to batteries.
      this._time += dt;
      acc += dt;
      if (acc > 0.05) {
        acc = 0;
        this._place();
      }
      return true;
    });
  }
}

// ------------------------------------------------------------------ scroll area

/**
 * <dt-scroll-area> A scroll container whose edges dissolve into the background with a Bayer ramp,
 * shown only when there is content beyond that edge. Replaces the usual gradient fade.
 *
 * Attributes: horizontal, edge (px, default 22 vertical / 24 horizontal). CSS: --dt-fade-color (default --dt-bg).
 * Size it with CSS (give it a height for vertical scrolling).
 */
export class DtScrollArea extends DtElement {
  static styles = /* css */ `
    :host { display: block; position: relative; overflow: hidden; }
    .scroller { position: absolute; inset: 0; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; }
    :host([horizontal]) .scroller { overflow-y: hidden; }
    .fade { position: absolute; pointer-events: none; background: var(--dt-fade-color, var(--dt-bg)); opacity: 0;
      transition: opacity 160ms ease; }
    .fade.on { opacity: calc(var(--dt-ramp-alpha-min, 0.55) + 0.45 * var(--dt-dither)); }
    .start, .end { left: 0; right: 0; }
    .start { top: 0; } .end { bottom: 0; }
    :host([horizontal]) .start, :host([horizontal]) .end { top: 0; bottom: 0; left: auto; right: auto; }
    :host([horizontal]) .start { left: 0; } :host([horizontal]) .end { right: 0; }
    .hairline { height: 1px !important; background: var(--dt-hairline); }
  `;

  render() {
    this.shadowRoot.innerHTML = `<div class="scroller" part="scroller" tabindex="0"><slot></slot></div><div class="fade start"></div><div class="fade end"></div>`;
    this._scroller = this.$('.scroller');
    this._scroller.addEventListener('scroll', () => this._sync(), { passive: true });
    new ResizeObserver(() => this._sync()).observe(this._scroller);
    this.themeChanged();
  }

  get scroller() {
    return this._scroller;
  }

  themeChanged() {
    const h = this.bool('horizontal');
    const len = this.num('edge', h ? D.edge.shelf : D.edge.scroll);
    const on = ditherIntensity(this) > 0;
    for (const [el, edge] of [[this.$('.start'), h ? 'left' : 'top'], [this.$('.end'), h ? 'right' : 'bottom']]) {
      el.removeAttribute('style');
      el.classList.toggle('hairline', !on && !h);
      if (on) {
        const t = rampTile(edge, len * (0.5 + 0.5 * ditherIntensity(this)), D.cell.fine);
        const reversed = edge === 'bottom' || edge === 'right';
        applyMask(el, t, h ? 'repeat-y' : 'repeat-x', reversed ? (h ? '100% 0' : '0 100%') : '0 0');
        el.style[h ? 'width' : 'height'] = `${h ? t.width : t.height}px`;
      }
    }
    this._sync();
  }

  _sync() {
    const s = this._scroller;
    const h = this.bool('horizontal');
    const pos = h ? s.scrollLeft : s.scrollTop;
    const max = h ? s.scrollWidth - s.clientWidth : s.scrollHeight - s.clientHeight;
    this.$('.start').classList.toggle('on', pos > 1);
    this.$('.end').classList.toggle('on', pos < max - 1);
  }
}

// ------------------------------------------------------------------ texture, fade

/**
 * <dt-texture> Fills its box with a flat, static dither of a palette colour.
 * Attributes: density (0..1, default 0.16), color (a role, default hairlineStrong), cell (px, default 1.5).
 */
export class DtTexture extends DtElement {
  static observedAttributes = ['density', 'color', 'cell'];
  static styles = `:host { display: block; } div { width: 100%; height: 100%; background: var(--_c); }`;
  render() {
    this.setAttribute('aria-hidden', 'true');
    this.shadowRoot.innerHTML = '<div></div>';
    this.update();
  }
  update() {
    const role = (this.getAttribute('color') || 'hairlineStrong').replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
    this.style.setProperty('--_c', `var(--dt-${role})`);
    this.themeChanged();
  }
  themeChanged() {
    const div = this.$('div');
    div.removeAttribute('style');
    if (ditherIntensity(this) > 0) applyMask(div, densityTile(this.num('density', D.textureDensity.artwork), this.num('cell', D.cell.fine)));
    else div.style.opacity = this.num('density', D.textureDensity.artwork) * 0.5;
  }
}

/**
 * <dt-fade> A free-standing strip that dissolves from transparent into a colour (default --dt-bg),
 * with a Bayer ramp. Attributes: edge (bottom | top | left | right: the solid side, default bottom), length (px).
 */
export class DtFade extends DtElement {
  static observedAttributes = ['edge', 'length'];
  static styles = `:host { display: block; pointer-events: none; } div { width: 100%; height: 100%; background: var(--dt-fade-color, var(--dt-bg)); opacity: calc(0.55 + 0.45 * var(--dt-dither)); }`;
  render() {
    this.setAttribute('aria-hidden', 'true');
    this.shadowRoot.innerHTML = '<div></div>';
    this.update();
  }
  update() {
    this.themeChanged();
  }
  themeChanged() {
    const edge = this.getAttribute('edge') || 'bottom';
    const vertical = edge === 'top' || edge === 'bottom';
    const len = this.num('length', D.edge.dock);
    if (vertical) this.style.height ||= `${len}px`;
    else this.style.width ||= `${len}px`;
    const div = this.$('div');
    div.removeAttribute('style');
    if (ditherIntensity(this) > 0) {
      const reversed = edge === 'bottom' || edge === 'right';
      applyMask(div, rampTile(edge, len, D.cell.fine), vertical ? 'repeat-x' : 'repeat-y', reversed ? (vertical ? '0 100%' : '100% 0') : '0 0');
    } else {
      div.style.background = `linear-gradient(to ${edge}, transparent, var(--dt-fade-color, var(--dt-bg)))`;
    }
  }
}

// ------------------------------------------------------------------ shape, equalizer

/**
 * <dt-shape> One of the expressive shapes. Attributes: name, size (px, default 24), spin (seconds per turn),
 * reverse, outline (stroke width in px). Colour: CSS `color` (default --dt-accent).
 */
export class DtShape extends DtElement {
  static observedAttributes = ['name', 'size', 'spin', 'outline', 'reverse'];
  static styles = /* css */ `
    :host { display: inline-block; vertical-align: middle; line-height: 0; color: var(--dt-accent); width: var(--_s, 24px); height: var(--_s, 24px); flex: none; }
    svg { width: 100%; height: 100%; overflow: visible; }
    :host([spin]) svg { animation: spin var(--_spin) linear infinite; }
    :host([reverse]) svg { animation-direction: reverse; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `;
  render() {
    this.setAttribute('aria-hidden', 'true');
    this.update();
  }
  update() {
    this.style.setProperty('--_s', `${this.num('size', 24)}px`);
    this.style.setProperty('--_spin', `${this.num('spin', 24)}s`);
    const stroke = this.num('outline', 0);
    const inset = stroke / 2;
    const d = pathD(points(this.getAttribute('name') || 'cookie9'), 100 - stroke, 100 - stroke);
    this.shadowRoot.innerHTML = `<svg viewBox="${-inset} ${-inset} 100 100"><path d="${d}" ${stroke ? `fill="none" stroke="currentColor" stroke-width="${stroke}" vector-effect="non-scaling-stroke"` : 'fill="currentColor"'}/></svg>`;
  }
}

/**
 * <dt-equalizer> The now-playing marker: little columns of square cells, in keeping with the dither grid.
 * Attributes: playing, size (px, default 18). Colour: CSS `color` (default --dt-accent).
 */
export class DtEqualizer extends DtElement {
  static observedAttributes = ['playing', 'size'];
  static styles = `:host { display: inline-block; line-height: 0; color: var(--dt-accent); vertical-align: middle; } canvas { display: block; }`;
  render() {
    this.setAttribute('role', 'img');
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', 'Now playing');
    this.shadowRoot.innerHTML = '<canvas></canvas>';
    this._p = 0.18;
    this.update();
  }
  update() {
    const s = this.num('size', 18);
    const c = this.$('canvas');
    c.width = c.height = Math.round(s * dpr());
    c.style.width = c.style.height = `${s}px`;
    this._draw();
    this._run();
  }
  connected() {
    this._run();
  }
  disconnected() {
    this._stop?.();
    this._stop = null;
  }
  themeChanged() {
    this._draw();
  }
  _run() {
    const on = this.bool('playing') && !reducedMotion() && this.isConnected;
    if (!on) {
      this._stop?.();
      this._stop = null;
      this._p = 0.18;
      return this._draw?.();
    }
    if (this._stop) return;
    this._stop = this.loop((dt) => {
      this._p = (this._p + dt / 1.1) % 1;
      this._draw();
      return true;
    });
  }
  _draw() {
    const c = this.$('canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = getComputedStyle(this).color;
    const rows = 5, cols = 3;
    const ch = H / rows, cw = W / (cols * 2 - 1);
    for (let i = 0; i < cols; i++) {
      const wave = Math.sin((this._p * (i + 1) + i * 0.31) * 2 * Math.PI);
      const level = Math.round(1 + ((wave + 1) / 2) * (rows - 1));
      for (let r = 0; r < level; r++) ctx.fillRect(Math.round(i * 2 * cw), Math.round(H - (r + 1) * ch), Math.round(cw), Math.round(ch) - Math.max(1, Math.round(dpr())));
    }
  }
}

customElements.define('dt-illustration', DtIllustration);
customElements.define('dt-reveal', DtReveal);
customElements.define('dt-backdrop', DtBackdrop);
customElements.define('dt-scroll-area', DtScrollArea);
customElements.define('dt-texture', DtTexture);
customElements.define('dt-fade', DtFade);
customElements.define('dt-shape', DtShape);
customElements.define('dt-equalizer', DtEqualizer);
