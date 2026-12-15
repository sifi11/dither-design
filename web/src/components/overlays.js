import { DtElement, icon, esc, Spring, tick } from '../core/element.js';
import { rampTile, applyMask } from '../core/bayer.js';
import { ditherIntensity, reducedMotion } from '../core/theme.js';
import { tokens } from '../tokens.js';
import './buttons.js';

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), dt-button, dt-icon-button, dt-chip, dt-switch, dt-text-field';

/** Shared behaviour for things that cover the page: scrim, Escape, focus in and back out. */
class OverlayElement extends DtElement {
  static observedAttributes = ['open'];

  get open() {
    return this.bool('open');
  }
  set open(v) {
    this.toggleAttribute('open', !!v);
  }
  show() {
    this.open = true;
  }
  close(reason = 'dismiss') {
    if (!this.open) return;
    this._reason = reason;
    this.open = false;
  }

  update(name) {
    if (name !== 'open') return;
    if (this.open) {
      this._returnFocus = document.activeElement;
      this.hidden = false;
      this._keys = (e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          this.close('escape');
        }
        if (e.key === 'Tab') this._trap(e);
      };
      document.addEventListener('keydown', this._keys, true);
      this.enter();
      requestAnimationFrame(() => (this.querySelector(FOCUSABLE) || this.$('[tabindex]'))?.focus());
      this.emit('open');
    } else {
      document.removeEventListener('keydown', this._keys, true);
      this.exit().then(() => {
        if (!this.open) this.hidden = true;
      });
      this._returnFocus?.focus?.();
      this.emit('close', { reason: this._reason || 'dismiss' });
      this._reason = null;
    }
  }

  _trap(e) {
    const items = [...this.querySelectorAll(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  connected() {
    if (!this.open) this.hidden = true;
  }

  /** Animate in / out; return a promise for the out. */
  enter() {}
  exit() {
    return Promise.resolve();
  }
}

const SCRIM_CSS = `.scrim { position: fixed; inset: 0; background: var(--dt-scrim); opacity: 0; transition: opacity 200ms ease; }
:host([open]) .scrim { opacity: var(--dt-scrim-alpha); }`;

/**
 * <dt-dialog> A centred card over a scrim. It springs in from slightly smaller and fades out.
 * The top edge dissolves into the card with a dithered band.
 *
 * Attributes: open, headline. Slots: default (body), actions (buttons; they share the row).
 * Methods: show(), close(). Events: open, close ({ reason }).
 */
export class DtDialog extends OverlayElement {
  static styles = /* css */ `
    :host { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 24px; }
    ${SCRIM_CSS}
    .card { position: relative; width: 100%; max-width: 400px; max-height: 100%; overflow: auto;
      background: var(--dt-surface); border-radius: var(--dt-radius-xl); box-shadow: inset 0 0 0 1px var(--dt-hairline-strong);
      transform: scale(0.9); opacity: 0;
      transition: transform 140ms ease, opacity 140ms ease; }
    :host([open]) .card { transform: none; opacity: 1;
      transition: transform var(--dt-spring-springy-ms) var(--dt-spring-springy), opacity 160ms ease; }
    .edge { height: var(--dt-edge-modal); background: var(--dt-hairline-strong); }
    .body { padding: 10px 22px 16px; }
    h2 { margin: 0; font: var(--dt-type-headline); letter-spacing: var(--dt-type-headline-tracking); color: var(--dt-text); }
    .content { padding-top: 12px; font: var(--dt-type-body); color: var(--dt-text-secondary); }
    .actions { display: flex; gap: 10px; padding-top: 20px; }
    ::slotted([slot="actions"]) { flex: 1; }
  `;
  render() {
    this.shadowRoot.innerHTML = `
      <div class="scrim" part="scrim"></div>
      <div class="card" role="dialog" aria-modal="true" part="card">
        <div class="edge"></div>
        <div class="body">
          <h2 id="h"></h2>
          <div class="content"><slot></slot></div>
          <div class="actions"><slot name="actions"></slot></div>
        </div>
      </div>`;
    this.$('.card').setAttribute('aria-labelledby', 'h');
    this.$('.scrim').addEventListener('click', () => this.close('scrim'));
    this.themeChanged();
    this._heading();
  }
  _heading() {
    this.$('h2').textContent = this.getAttribute('headline') || '';
  }
  update(name) {
    this._heading();
    super.update(name);
  }
  static get observedAttributes() {
    return ['open', 'headline'];
  }
  themeChanged() {
    const edge = this.$('.edge');
    edge.removeAttribute('style');
    if (ditherIntensity(this) > 0) applyMask(edge, rampTile('top', tokens.dither.edge.modal, tokens.dither.cell.fine), 'repeat-x');
    else edge.style.height = '0';
  }
  exit() {
    return new Promise((r) => setTimeout(r, reducedMotion() ? 0 : 160));
  }
}

/**
 * <dt-sheet> A detached bottom sheet that springs up over a scrim. Drag it down (or fling it) to
 * dismiss; the handle stretches as it is pulled away.
 *
 * Attributes: open, label (accessible name). Slot: default. Methods: show(), close(). Events: open, close.
 */
export class DtSheet extends OverlayElement {
  static styles = /* css */ `
    :host { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: flex-end; justify-content: center; padding: 8px; }
    ${SCRIM_CSS}
    .card { position: relative; width: 100%; max-width: 560px; max-height: calc(100% - 40px); overflow: hidden; display: flex; flex-direction: column;
      background: var(--dt-surface); border-radius: var(--dt-radius-xl); box-shadow: inset 0 0 0 1px var(--dt-hairline-strong);
      transform: translateY(calc(100% + 8px)); touch-action: none; }
    .handle { height: 24px; flex: none; display: grid; place-items: center; cursor: grab; }
    .handle i { width: 40px; height: 5px; border-radius: 3px; background: var(--dt-hairline-strong); transform: scaleX(var(--_stretch, 1)); }
    .content { overflow: auto; overscroll-behavior: contain; touch-action: pan-y; padding-bottom: 8px; }
  `;
  render() {
    this.shadowRoot.innerHTML = `
      <div class="scrim" part="scrim"></div>
      <div class="card" role="dialog" aria-modal="true" part="card"><div class="handle"><i></i></div><div class="content"><slot></slot></div></div>`;
    this._card = this.$('.card');
    this._pos = new Spring(1, tokens.springs.sheet);
    this.$('.scrim').addEventListener('click', () => this.close('scrim'));
    this._card.setAttribute('aria-label', this.getAttribute('label') || 'Sheet');

    // Dragging from the handle or the body (outside a scrolled list) moves the sheet.
    let startY = 0, startPos = 0, lastY = 0, lastT = 0, velocity = 0, dragging = false;
    this._card.addEventListener('pointerdown', (e) => {
      const content = this.$('.content');
      if (e.composedPath().includes(content) && content.scrollTop > 0) return;
      if (e.target.closest?.('button,input,textarea,select,a')) return;
      dragging = true;
      startY = lastY = e.clientY;
      lastT = performance.now();
      startPos = this._pos.value;
      this._card.setPointerCapture(e.pointerId);
      this._stopAnim?.();
    });
    this._card.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const h = this._card.offsetHeight || 1;
      this._pos.value = this._pos.target = Math.max(0, startPos + (e.clientY - startY) / h);
      const now = performance.now();
      velocity = (e.clientY - lastY) / Math.max(1, now - lastT);
      lastY = e.clientY;
      lastT = now;
      this._paint();
    });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      if (velocity > 1.1 || (this._pos.value > 0.35 && velocity > -0.4)) this.close('drag');
      else this._to(0);
    };
    this._card.addEventListener('pointerup', release);
    this._card.addEventListener('pointercancel', release);
  }
  _paint() {
    const p = this._pos.value;
    this._card.style.transform = `translateY(calc(${p * 100}% + ${p * 8}px))`;
    this._card.style.setProperty('--_stretch', 1 + Math.min(1, Math.max(0, p)) * 0.8);
    this.$('.scrim').style.opacity = this.open ? `calc(var(--dt-scrim-alpha) * ${Math.min(1, Math.max(0, 1 - p))})` : '';
  }
  _to(target) {
    this._stopAnim?.();
    this._pos.target = target;
    return new Promise((resolve) => {
      this._stopAnim = this.loop((dt) => {
        const moving = this._pos.step(dt);
        this._paint();
        if (!moving) resolve();
        return moving;
      });
    });
  }
  enter() {
    this._pos.spec = tokens.springs.sheet;
    this._to(0);
  }
  exit() {
    this._stopAnim?.();
    if (reducedMotion()) {
      this._pos.value = 1;
      this._paint();
      return Promise.resolve();
    }
    // Leave on a quick tween, not a spring.
    const from = this._pos.value;
    const start = performance.now();
    return new Promise((resolve) => {
      this._stopAnim = this.loop((_, now) => {
        const t = Math.min(1, (now - start) / 200);
        this._pos.value = this._pos.target = from + (1 - from) * t * t;
        this._paint();
        if (t >= 1) resolve();
        return t < 1;
      });
    });
  }
}

/**
 * <dt-menu> A card of choices that grows out of its anchor. Choosing, tapping outside or Escape closes it.
 * Children: <dt-menu-item icon="…" selected danger value="…">Label</dt-menu-item>.
 * Methods: openAt(anchorElement), close(). Events: select ({ value, item }), close.
 */
export class DtMenu extends OverlayElement {
  static styles = /* css */ `
    :host { position: fixed; inset: 0; z-index: 1000; }
    .card { position: fixed; min-width: 232px; max-width: 320px; max-height: calc(100vh - 24px); overflow: auto; padding: 6px;
      background: var(--dt-raised); border-radius: 24px; box-shadow: inset 0 0 0 1px var(--dt-hairline-strong);
      transform: scale(0.6); opacity: 0; transform-origin: var(--_origin, top right);
      transition: transform 120ms ease, opacity 120ms ease; }
    :host([open]) .card { transform: none; opacity: 1; transition: transform var(--dt-spring-snappy-ms) var(--dt-spring-bouncy), opacity 120ms ease; }
  `;
  render() {
    this.shadowRoot.innerHTML = `<div class="card" role="menu" part="card"><slot></slot></div>`;
    this.addEventListener('click', (e) => {
      if (e.target === this) return this.close('scrim');
      const item = e.target.closest('dt-menu-item');
      if (!item || item.hasAttribute('disabled')) return;
      tick();
      this.emit('select', { value: item.getAttribute('value') ?? item.textContent.trim(), item });
      this.close('select');
    });
    this.addEventListener('keydown', (e) => {
      const items = [...this.querySelectorAll('dt-menu-item')];
      const i = items.indexOf(document.activeElement);
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (d) {
        e.preventDefault();
        items[(i + d + items.length) % items.length]?.focus();
      }
    });
  }
  openAt(anchor) {
    const r = anchor.getBoundingClientRect();
    this.show();
    const card = this.$('.card');
    const m = 12, gap = 4;
    const w = card.offsetWidth, h = card.offsetHeight;
    const below = innerHeight - r.bottom - gap - m;
    const above = r.top - gap - m;
    const flip = h > below && above > below;
    const x = Math.min(innerWidth - w - m, Math.max(m, r.right - w));
    card.style.left = `${x}px`;
    card.style.top = flip ? `${Math.max(m, r.top - gap - h)}px` : `${r.bottom + gap}px`;
    card.style.setProperty('--_origin', `${flip ? 'bottom' : 'top'} right`);
  }
  exit() {
    return new Promise((r) => setTimeout(r, reducedMotion() ? 0 : 130));
  }
}

export class DtMenuItem extends DtElement {
  static observedAttributes = ['icon', 'selected', 'danger', 'disabled'];
  static styles = /* css */ `
    :host { display: flex; align-items: center; gap: 14px; min-height: var(--dt-size-min-touch); padding: 0 14px; border-radius: 99px; cursor: pointer;
      font: var(--dt-type-body); color: var(--dt-text); --_icon: 19px; position: relative; outline: none; }
    :host(:focus-visible) { box-shadow: inset 0 0 0 2px var(--dt-accent); }
    :host([selected]) { background: var(--dt-accent-wash); color: var(--dt-accent); }
    :host([danger]) { color: var(--dt-danger); }
    :host([disabled]) { opacity: 0.4; cursor: default; }
    .lead { color: var(--dt-text-secondary); display: inline-flex; }
    :host([selected]) .lead, :host([danger]) .lead { color: inherit; }
    .label { flex: 1; white-space: nowrap; }
    .trail { width: 18px; display: inline-flex; --_icon: 18px; color: var(--dt-accent); }
  `;
  render() {
    this.setAttribute('role', 'menuitem');
    this.tabIndex = -1;
    this.shadowRoot.innerHTML = `<span class="lead state"></span><span class="label"><slot></slot></span><span class="trail"></span>`;
    this.update();
  }
  update() {
    this.$('.lead').innerHTML = icon(this.getAttribute('icon'));
    this.$('.trail').innerHTML = this.bool('selected') ? icon('dt-check') : '';
    this.setAttribute('aria-disabled', String(this.bool('disabled')));
  }
}

// ------------------------------------------------------------------ toast

class DtToastHost extends DtElement {
  static styles = /* css */ `
    :host { position: fixed; left: 0; right: 0; bottom: var(--dt-toast-bottom, 24px); z-index: 1100; display: flex; justify-content: center; pointer-events: none; padding: 0 16px; }
    .toast { pointer-events: auto; width: 100%; max-width: var(--dt-size-dock-max-width); min-height: 52px; display: flex; align-items: center; gap: 10px;
      padding: 0 8px 0 20px; border-radius: 26px; background: var(--dt-high); box-shadow: inset 0 0 0 1px var(--dt-hairline-strong);
      font: var(--dt-type-body); color: var(--dt-text); touch-action: pan-y;
      animation: in var(--dt-spring-snappy-ms) var(--dt-spring-snappy) both; }
    .toast.plain { padding-right: 20px; }
    .toast.out { animation: out 160ms ease both; }
    .msg { flex: 1; padding: 10px 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    @keyframes in { from { transform: translateY(50%) scale(0.92); opacity: 0; } }
    @keyframes out { to { transform: translateY(33%); opacity: 0; } }
  `;
  render() {
    this.setAttribute('aria-live', 'polite');
  }
  show(message, { action, onAction, duration = 4000 } = {}) {
    this.dismiss();
    const el = document.createElement('div');
    el.className = `toast${action ? '' : ' plain'}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="msg">${esc(message)}</span>${action ? `<dt-button compact>${esc(action)}</dt-button>` : ''}`;
    el.querySelector('dt-button')?.addEventListener('click', () => {
      this.dismiss(el);
      onAction?.();
    });
    // Swipe sideways to be rid of it.
    let x0 = null, dx = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('dt-button')) return;
      x0 = e.clientX;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      dx = e.clientX - x0;
      el.style.transform = `translateX(${dx}px)`;
      el.style.opacity = 1 - Math.min(0.9, Math.abs(dx) / 240);
    });
    el.addEventListener('pointerup', () => {
      if (x0 === null) return;
      x0 = null;
      if (Math.abs(dx) > 96) this.dismiss(el);
      else {
        el.style.transition = `transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy), opacity 160ms`;
        el.style.transform = '';
        el.style.opacity = '';
      }
      dx = 0;
    });
    this.shadowRoot.append(el);
    this._current = el;
    if (duration > 0) this._timer = setTimeout(() => this.dismiss(el), duration);
    return { dismiss: () => this.dismiss(el) };
  }
  dismiss(el = this._current) {
    clearTimeout(this._timer);
    if (!el || el.classList.contains('out')) return;
    el.classList.add('out');
    setTimeout(() => el.remove(), reducedMotion() ? 0 : 170);
    if (this._current === el) this._current = null;
  }
}

/**
 * Shows a toast: a floating capsule near the bottom of the window. Swipe it sideways to dismiss.
 * toast('Saved to library', { action: 'Undo', onAction: () => …, duration: 4000 })
 */
export function toast(message, options) {
  let host = document.querySelector('dt-toast-host');
  if (!host) document.body.append((host = document.createElement('dt-toast-host')));
  return host.show(message, options);
}

customElements.define('dt-dialog', DtDialog);
customElements.define('dt-sheet', DtSheet);
customElements.define('dt-menu', DtMenu);
customElements.define('dt-menu-item', DtMenuItem);
customElements.define('dt-toast-host', DtToastHost);
