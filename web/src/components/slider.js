import { DtElement, Spring, tick } from '../core/element.js';
import { threshold, dpr } from '../core/bayer.js';
import { ditherIntensity, reducedMotion } from '../core/theme.js';
import { tokens } from '../tokens.js';

/**
 * <dt-slider> Slider and seek bar, expressive style: a tall narrow thumb set in a gap in the track.
 * With `wave` the played part ripples as a travelling wave, calming while scrubbing. A `buffered`
 * stretch reads as a dithered half-tone between played and unplayed.
 *
 * Attributes: value (0..1), buffered (0..1), wave, step (keyboard, default 0.05), disabled, label.
 * Events: `input` while dragging, `change` on release. Property `value`.
 */
export class DtSlider extends DtElement {
  static observedAttributes = ['value', 'buffered', 'wave', 'disabled', 'label'];
  static styles = /* css */ `
    :host { display: block; height: 40px; touch-action: none; cursor: pointer; --_c: var(--dt-slider-color, var(--dt-accent)); }
    :host([disabled]) { cursor: default; }
    canvas { display: block; width: 100%; height: 100%; }
    :host(:focus-visible) { outline: 2px solid var(--dt-accent); outline-offset: 2px; border-radius: 8px; }
  `;

  render() {
    this.shadowRoot.innerHTML = '<canvas part="canvas"></canvas>';
    this._canvas = this.$('canvas');
    this._ctx = this._canvas.getContext('2d');
    this._grow = new Spring(0, tokens.springs.springy);
    this._calm = new Spring(1, tokens.springs.gentle);
    this._phase = 0;
    this._value = this.num('value', 0);
    this.setAttribute('role', 'slider');
    this.setAttribute('aria-valuemin', '0');
    this.setAttribute('aria-valuemax', '100');
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    new ResizeObserver(() => this._resize()).observe(this);

    this.addEventListener('pointerdown', (e) => {
      if (this.bool('disabled')) return;
      this.setPointerCapture(e.pointerId);
      this._dragging = true;
      this._grow.target = 1;
      this._calm.target = 0;
      this._set(this._fraction(e.clientX), 'input');
      tick();
      this._animate();
    });
    this.addEventListener('pointermove', (e) => {
      if (this._dragging) this._set(this._fraction(e.clientX), 'input');
    });
    const end = () => {
      if (!this._dragging) return;
      this._dragging = false;
      this._grow.target = 0;
      this._calm.target = 1;
      this.emit('change', { value: this._value });
      this._animate();
    };
    this.addEventListener('pointerup', end);
    this.addEventListener('pointercancel', end);
    this.addEventListener('keydown', (e) => {
      if (this.bool('disabled')) return;
      const step = this.num('step', 0.05);
      const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, Home: -1, End: 1 }[e.key];
      if (d === undefined) return;
      e.preventDefault();
      this._set(this._value + d, 'input');
      this.emit('change', { value: this._value });
    });
    this.update();
  }

  _fraction(clientX) {
    const r = this.getBoundingClientRect();
    return (clientX - r.left - 10) / Math.max(1, r.width - 20);
  }

  _set(v, event) {
    this._value = Math.min(1, Math.max(0, v));
    this.setAttribute('aria-valuenow', Math.round(this._value * 100));
    if (event) this.emit(event, { value: this._value });
    this.draw();
  }

  _resize() {
    const r = dpr();
    this._w = this.clientWidth;
    this._h = this.clientHeight;
    this._canvas.width = Math.round(this._w * r);
    this._canvas.height = Math.round(this._h * r);
    this.draw();
  }

  update(name) {
    if (name === undefined || name === 'value') this._set(this.num('value', 0));
    const label = this.getAttribute('label');
    label ? this.setAttribute('aria-label', label) : this.removeAttribute('aria-label');
    this.setAttribute('aria-disabled', String(this.bool('disabled')));
    this._animate();
    this.draw();
  }

  themeChanged() {
    this.draw();
  }

  connected() {
    this._animate();
  }

  disconnected() {
    this._stop?.();
    this._stop = null;
  }

  _animate() {
    if (this._stop || !this.isConnected) return;
    this._stop = this.loop((dt) => {
      const a = this._grow.step(dt);
      const b = this._calm.step(dt);
      const waving = this.bool('wave') && !reducedMotion();
      if (waving) this._phase = (this._phase + dt / 1.4) % 1;
      this.draw();
      if (a || b || waving) return true;
      this._stop = null;
      return false;
    });
  }

  draw() {
    const ctx = this._ctx;
    if (!ctx || !this._w) return;
    const r = dpr();
    const w = this._w;
    const h = this._h;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const style = getComputedStyle(this);
    const get = (n) => style.getPropertyValue(n).trim();
    const enabled = !this.bool('disabled');
    const accent = enabled ? get('--_c') || get('--dt-accent') : get('--dt-text-tertiary');
    const grow = this._grow.value;
    const pad = 10;
    const span = w - pad * 2;
    const thick = 4;
    const mid = h / 2;
    const x = pad + span * this._value;
    const gap = 5 + grow;
    const thumbW = 4 + 2 * grow;
    const thumbH = 22 + 6 * grow;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = thick;

    // Unplayed track, from the thumb's gap to the end, with a stop dot at the end.
    const restStart = Math.min(pad + span, x + thumbW / 2 + gap);
    if (restStart < pad + span) {
      ctx.strokeStyle = get('--dt-hairline-strong');
      ctx.beginPath();
      ctx.moveTo(restStart, mid);
      ctx.lineTo(pad + span, mid);
      ctx.stroke();
      const loadedEnd = pad + span * Math.min(1, Math.max(0, this.num('buffered', 0)));
      if (loadedEnd > restStart) {
        ctx.fillStyle = get('--dt-text-tertiary');
        const top = mid - thick / 2;
        if (ditherIntensity(this) > 0) {
          // Buffered audio as a 50% Bayer half-tone, in whole device pixels.
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          const cell = Math.max(1, Math.round(r));
          const y0 = Math.round(top * r);
          for (let px = Math.round(restStart * r), cx = 0; px < loadedEnd * r; px += cell, cx++) {
            for (let cy = 0; cy * cell < thick * r; cy++) if (threshold(cx, cy) < 0.5) ctx.fillRect(px, y0 + cy * cell, cell, cell);
          }
          ctx.setTransform(r, 0, 0, r, 0, 0);
        } else {
          ctx.globalAlpha = 0.5;
          ctx.fillRect(restStart, top, loadedEnd - restStart, thick);
          ctx.globalAlpha = 1;
        }
      }
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(pad + span - 1, mid, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Played track up to the gap, waving when asked to.
    const playedEnd = x - thumbW / 2 - gap;
    if (playedEnd > pad) {
      ctx.strokeStyle = accent;
      const amp = (this.bool('wave') ? 1 : 0) * this._calm.value * 3;
      ctx.beginPath();
      if (amp > 0.2) {
        const len = 30;
        const shift = this._phase * len;
        const y = (px, taper) => mid + amp * taper * Math.sin(((px - shift) / len) * Math.PI * 2);
        ctx.moveTo(pad, y(pad, 1));
        for (let px = pad; px < playedEnd; ) {
          px = Math.min(playedEnd, px + 2);
          // The wave tapers into the thumb so it meets the gap flat.
          ctx.lineTo(px, y(px, Math.min(1, Math.max(0, (playedEnd - px) / (len * 0.5)))));
        }
      } else {
        ctx.moveTo(pad, mid);
        ctx.lineTo(playedEnd, mid);
      }
      ctx.stroke();
    }

    if (enabled) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(x - thumbW / 2, mid - thumbH / 2, thumbW, thumbH, thumbW / 2);
      ctx.fill();
    }
  }

  get value() {
    return this._value ?? this.num('value', 0);
  }
  set value(v) {
    if (this._dragging) return;
    this._set(+v);
  }
}

customElements.define('dt-slider', DtSlider);
