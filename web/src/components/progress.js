import { DtElement } from '../core/element.js';
import { densityTile, rampTile, shimmerTile, applyMask, SHIMMER_CELLS, cellPx, dpr } from '../core/bayer.js';
import { ditherIntensity, reducedMotion } from '../core/theme.js';
import { points, morph, drawPath, maskUrl, LOADING } from '../core/shapes.js';
import { tokens } from '../tokens.js';

/**
 * <dt-progress> Progress drawn as a solid bar whose leading edge breaks up into Bayer cells, on a
 * half-tone speckled track. `indeterminate` sends a dither wave across instead.
 *
 * Attributes: value (0..1), indeterminate, label. CSS: --dt-progress-color, --dt-progress-track, height.
 */
export class DtProgress extends DtElement {
  static observedAttributes = ['value', 'indeterminate'];
  static styles = /* css */ `
    :host { display: block; height: 4px; position: relative; overflow: hidden; --_c: var(--dt-progress-color, var(--dt-accent)); --_t: var(--dt-progress-track, var(--dt-hairline)); }
    .track, .fill, .tail, .wave { position: absolute; top: 0; bottom: 0; }
    .track { left: 0; right: 0; background: var(--_t); }
    .fill { left: 0; background: var(--_c); }
    .tail { background: var(--_c); }
    .wave { left: 0; right: 0; background: var(--_c); animation: wave var(--dt-duration-shimmer) steps(var(--_steps)) infinite; }
    @keyframes wave { to { -webkit-mask-position: var(--_period) 0; mask-position: var(--_period) 0; } }
    .fill, .tail { transition: width 300ms ease, left 300ms ease; }
  `;

  render() {
    this.shadowRoot.innerHTML = `<div class="track" part="track"></div><div class="fill" part="indicator"></div><div class="tail"></div><div class="wave" hidden></div>`;
    this.setAttribute('role', 'progressbar');
    this.setAttribute('aria-valuemin', '0');
    this.setAttribute('aria-valuemax', '1');
    this.themeChanged();
  }

  themeChanged() {
    const on = ditherIntensity(this) > 0;
    const track = this.$('.track');
    const tail = this.$('.tail');
    const wave = this.$('.wave');
    this._dither = on;
    for (const el of [track, tail, wave]) el.removeAttribute('style');
    if (on) {
      applyMask(track, densityTile(0.5, 1));
      applyMask(tail, rampTile('left', tokens.dither.progressTail, 1), 'repeat-y', '100% 0');
      const w = shimmerTile(1);
      applyMask(wave, w, 'repeat-x');
      wave.style.setProperty('--_period', `${w.width}px`);
      wave.style.setProperty('--_steps', SHIMMER_CELLS);
    }
    this.update();
  }

  update() {
    const indeterminate = this.bool('indeterminate');
    const v = Math.min(1, Math.max(0, this.num('value', 0)));
    this.$('.wave').hidden = !indeterminate;
    const fill = this.$('.fill');
    const tail = this.$('.tail');
    fill.hidden = tail.hidden = indeterminate;
    if (indeterminate) {
      this.removeAttribute('aria-valuenow');
      return;
    }
    this.setAttribute('aria-valuenow', v);
    if (!this._dither) {
      fill.style.width = `${v * 100}%`;
      tail.hidden = true;
      return;
    }
    // The solid part stops short of the end; the ramp tile dissolves the last 22px.
    const t = `min(${tokens.dither.progressTail}px, ${v * 100}%)`;
    fill.style.width = `calc(${v * 100}% - ${t})`;
    tail.style.left = `calc(${v * 100}% - ${t})`;
    tail.style.width = t;
  }

  get value() {
    return this.num('value', 0);
  }
  set value(v) {
    this.setAttribute('value', v);
  }
}

/**
 * <dt-skeleton> Loading placeholder: a dither wave travelling across a flat block.
 * Size it with CSS. Attributes: shape (rect | circle | any shape name), radius.
 */
export class DtSkeleton extends DtElement {
  static observedAttributes = ['shape', 'radius'];
  static styles = /* css */ `
    :host { display: block; position: relative; overflow: hidden; background: var(--dt-surface); border-radius: var(--_r, var(--dt-radius-xs)); }
    :host([shape="circle"]) { border-radius: 50%; }
    .wave { position: absolute; inset: 0; background: var(--dt-hairline-strong); opacity: calc(0.4 + 0.6 * var(--dt-dither)); animation: wave var(--dt-duration-shimmer) steps(var(--_steps)) infinite; }
    .pulse { position: absolute; inset: 0; background: var(--dt-hairline-strong); animation: pulse var(--dt-duration-shimmer) ease-in-out infinite; }
    @keyframes wave { from { -webkit-mask-position: 0 0; mask-position: 0 0; } to { -webkit-mask-position: var(--_period) 0; mask-position: var(--_period) 0; } }
    @keyframes pulse { 0%, 100% { opacity: 0.12; } 50% { opacity: 0.28; } }
  `;

  render() {
    this.setAttribute('aria-hidden', 'true');
    this.shadowRoot.innerHTML = `<div class="wave"></div>`;
    this.themeChanged();
  }

  themeChanged() {
    const layer = this.shadowRoot.firstElementChild;
    layer.removeAttribute('style');
    if (ditherIntensity(this) > 0) {
      layer.className = 'wave';
      const t = shimmerTile(1.5);
      applyMask(layer, t, 'repeat');
      layer.style.setProperty('--_period', `${t.width}px`);
      layer.style.setProperty('--_steps', SHIMMER_CELLS);
    } else layer.className = 'pulse';
    this.update();
  }

  update() {
    const shape = this.getAttribute('shape');
    if (shape && shape !== 'rect' && shape !== 'circle') {
      this.style.setProperty('-webkit-mask', `${maskUrl(shape)} center / 100% 100% no-repeat`);
      this.style.setProperty('mask', `${maskUrl(shape)} center / 100% 100% no-repeat`);
    }
    const r = this.getAttribute('radius');
    if (r) this.style.setProperty('--_r', /^\d+$/.test(r) ? `${r}px` : `var(--dt-radius-${r})`);
  }
}

/** Ease that holds at both ends, so every shape is seen whole before it turns into the next. */
function hold(t) {
  const x = Math.min(1, Math.max(0, (t - 0.18) / 0.64));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * <dt-loading> The loading indicator: a shape that turns as it morphs through the expressive set.
 * Reduced motion holds a single still shape.
 *
 * Attributes: size (px, default 40), contained, label (default "Loading"; empty hides it from screen readers).
 * CSS: --dt-loading-color, --dt-loading-container.
 */
export class DtLoading extends DtElement {
  static observedAttributes = ['size', 'contained'];
  static styles = /* css */ `
    :host { display: inline-block; vertical-align: middle; line-height: 0; color: var(--dt-loading-color, var(--dt-accent)); }
    canvas { display: block; }
  `;

  render() {
    this.shadowRoot.innerHTML = '<canvas></canvas>';
    this._canvas = this.$('canvas');
    this._ctx = this._canvas.getContext('2d');
    this._pts = new Float64Array(points('circle').length);
    this._t = 0;
    const label = this.getAttribute('label');
    if (label === '') this.setAttribute('aria-hidden', 'true');
    else {
      this.setAttribute('role', 'progressbar');
      this.setAttribute('aria-label', label || 'Loading');
    }
    this.update();
  }

  update() {
    const size = this.num('size', 40);
    const r = dpr();
    this._canvas.width = this._canvas.height = Math.round(size * r);
    this._canvas.style.width = this._canvas.style.height = `${size}px`;
    this._size = size;
    this.draw();
  }

  connected() {
    if (this._stop) return;
    const period = tokens.durations.loadingShape;
    this._stop = this.loop((dt) => {
      if (reducedMotion()) {
        this._t = 0;
        this.draw();
        return true;
      }
      this._t = (this._t + (dt * 1000) / period) % LOADING.length;
      this.draw();
      return true;
    });
  }

  disconnected() {
    this._stop?.();
    this._stop = null;
  }

  themeChanged() {
    this.draw();
  }

  draw() {
    const ctx = this._ctx;
    if (!ctx) return;
    const r = dpr();
    const s = this._size;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.clearRect(0, 0, s, s);
    const style = getComputedStyle(this);
    const t = this._t;
    const i = Math.floor(t);
    const local = hold(t - i);
    const degrees = t * 140 + local * 90;
    let inner = s;
    if (this.bool('contained')) {
      ctx.fillStyle = style.getPropertyValue('--dt-loading-container').trim() || style.getPropertyValue('--dt-accent-wash').trim();
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2);
      ctx.fill();
      inner = s * 0.62;
    }
    const off = (s - inner) / 2;
    morph(LOADING[i % LOADING.length], LOADING[(i + 1) % LOADING.length], local, this._pts);
    drawPath(ctx, this._pts, off, off, inner, inner, degrees);
    ctx.fillStyle = style.color;
    ctx.fill();
  }
}

customElements.define('dt-progress', DtProgress);
customElements.define('dt-skeleton', DtSkeleton);
customElements.define('dt-loading', DtLoading);
