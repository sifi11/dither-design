import { DtElement, icon, esc, Spring, tick } from '../core/element.js';
import { tokens } from '../tokens.js';

const DISC = 48;
const RIM = 8;
const LEAD = { dampingRatio: 0.78, stiffness: 620 };
const TRAIL = { dampingRatio: 0.86, stiffness: 300 };

/**
 * <dt-nav> The floating navigation: a detached capsule of round buttons. A filled disc travels to
 * the selected one, its leading edge running ahead so it stretches on the way, and opens into a
 * short capsule that names it.
 *
 * Children: <dt-nav-item icon="home" label="Home"></dt-nav-item>. Attribute: value (index). Fires `change`.
 */
export class DtNav extends DtElement {
  static observedAttributes = ['value'];
  static styles = /* css */ `
    :host { display: block; height: var(--dt-size-nav); max-width: var(--dt-size-dock-max-width); margin: 0 auto; }
    .capsule { position: relative; height: 100%; border-radius: 999px; background: var(--dt-raised); box-shadow: inset 0 0 0 1px var(--dt-hairline-strong); }
    .disc { position: absolute; top: 8px; height: ${DISC}px; border-radius: 999px; background: var(--dt-accent); }
    .capsule > button { --_press: var(--dt-press-scale-nav); position: absolute; top: 8px; height: ${DISC}px; border-radius: 999px; display: flex; align-items: center; overflow: hidden;
      color: var(--dt-text-secondary); --_icon: 22px;
      transition: left var(--dt-spring-snappy-ms) var(--dt-spring-snappy), width var(--dt-spring-snappy-ms) var(--dt-spring-snappy), color 200ms ease, transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy); }
    .capsule > button[aria-selected="true"] { color: var(--dt-on-accent); --_fill: 1; }
    .glyph { width: ${DISC}px; height: ${DISC}px; flex: none; display: grid; place-items: center; }
    button[aria-selected="true"] .glyph > * { animation: pop var(--dt-spring-springy-ms) var(--dt-spring-springy); }
    @keyframes pop { from { transform: rotate(-90deg) scale(0.55); } }
    .label { font: var(--dt-type-mono-small); font-size: 11px; letter-spacing: var(--dt-type-mono-small-tracking); text-transform: uppercase; white-space: nowrap; padding-right: 2px; opacity: 0; transition: opacity 120ms ease; }
    button[aria-selected="true"].wide .label { opacity: 1; transition: opacity 200ms ease 120ms; }
    @media (prefers-reduced-motion: reduce) { button[aria-selected="true"] .glyph > * { animation: none; } }
  `;

  render() {
    this.shadowRoot.innerHTML = `<div class="capsule" role="tablist" part="capsule"><div class="disc"></div><slot hidden></slot></div>`;
    this._capsule = this.$('.capsule');
    this._disc = this.$('.disc');
    this._left = new Spring(0, LEAD);
    this._right = new Spring(0, LEAD);
    this._prev = this.value;
    this.$('slot').addEventListener('slotchange', () => this._build());
    new ResizeObserver(() => this._layout(true)).observe(this);
    this._capsule.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const i = +b.dataset.i;
      if (i !== this.value) {
        tick();
        this.value = i;
        this.emit('change', { value: i, item: this._items[i] });
      }
    });
    this._capsule.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      const i = (this.value + d + this._items.length) % this._items.length;
      this.value = i;
      this._buttons[i].focus();
      this.emit('change', { value: i, item: this._items[i] });
    });
    this._build();
  }

  get value() {
    return this.num('value', 0);
  }
  set value(v) {
    this.setAttribute('value', v);
  }

  _build() {
    if (!this._capsule) return;
    this._items = [...this.querySelectorAll(':scope > dt-nav-item')];
    this._capsule.querySelectorAll('button').forEach((b) => b.remove());
    this._buttons = this._items.map((item, i) => {
      const b = document.createElement('button');
      b.className = 'state press';
      b.dataset.i = i;
      b.setAttribute('role', 'tab');
      const label = item.getAttribute('label') || '';
      b.setAttribute('aria-label', label);
      b.innerHTML = `<span class="glyph">${icon(item.getAttribute('icon'))}</span><span class="label">${esc(label)}</span>`;
      this._capsule.append(b);
      return b;
    });
    this._layout(true);
  }

  update() {
    this._layout(false);
  }

  _layout(snap) {
    const n = this._buttons?.length;
    if (!n || !this.clientWidth) return;
    const sel = Math.min(n - 1, this.value);
    // Where every button belongs once things have settled.
    const inner = this.clientWidth - RIM * 2;
    const label = this._buttons[sel].querySelector('.label');
    const wanted = label.scrollWidth + 18;
    const room = inner - DISC * n;
    const extra = wanted <= room ? wanted : 0;
    const gap = (room - extra) / Math.max(1, n - 1);
    let x = RIM;
    this._buttons.forEach((b, i) => {
      const w = i === sel ? DISC + extra : DISC;
      b.style.left = `${x}px`;
      b.style.width = `${w}px`;
      b.setAttribute('aria-selected', String(i === sel));
      b.tabIndex = i === sel ? 0 : -1;
      b.classList.toggle('wide', i === sel && extra > 0);
      if (i === sel) {
        this._left.target = x;
        this._right.target = x + w;
      }
      x += w + gap;
    });
    // The disc's leading edge runs ahead of its trailing one, so it stretches as it travels.
    const forward = sel >= this._prev;
    this._left.spec = forward ? TRAIL : LEAD;
    this._right.spec = forward ? LEAD : TRAIL;
    this._prev = sel;
    if (snap) {
      this._left.value = this._left.target;
      this._right.value = this._right.target;
    }
    this._stop?.();
    const paint = () => {
      const l = this._left.value, r = this._right.value;
      this._disc.style.left = `${l}px`;
      this._disc.style.width = `${Math.max(DISC * 0.8, r - l)}px`;
    };
    paint();
    this._stop = this.loop((dt) => {
      const a = this._left.step(dt);
      const b = this._right.step(dt);
      paint();
      return a || b;
    });
  }
}

export class DtNavItem extends HTMLElement {
  static observedAttributes = ['icon', 'label'];
  attributeChangedCallback() {
    this.parentElement?._build?.();
  }
}

customElements.define('dt-nav', DtNav);
customElements.define('dt-nav-item', DtNavItem);
