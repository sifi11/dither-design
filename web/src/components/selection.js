import { DtElement, icon, esc, tick } from '../core/element.js';

/**
 * <dt-chip> A filter chip. Selecting it springs a check in ahead of its label.
 * Attributes: selected, icon, disabled. Fires `change`.
 */
export class DtChip extends DtElement {
  static observedAttributes = ['selected', 'icon', 'disabled'];
  static delegatesFocus = true;
  static styles = /* css */ `
    :host { display: inline-flex; align-items: center; min-height: var(--dt-size-min-touch); vertical-align: middle; }
    button {
      --_press: var(--dt-press-scale-chip); --_icon: 16px; --_h: var(--dt-size-chip);
      position: relative; display: inline-flex; align-items: center; gap: 6px;
      height: var(--_h); padding: 0 16px; border-radius: calc(var(--_h) / 2);
      font: var(--dt-type-button); letter-spacing: var(--dt-type-button-tracking); white-space: nowrap;
      color: var(--dt-text-secondary); background: transparent; box-shadow: inset 0 0 0 1px var(--dt-hairline-strong);
      transition:
        transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy),
        border-radius var(--dt-spring-springy-ms) var(--dt-spring-springy),
        background-color var(--dt-spring-snappy-ms) ease, color var(--dt-spring-snappy-ms) ease, box-shadow var(--dt-spring-snappy-ms) ease;
    }
    button::before { content: ''; position: absolute; left: 0; right: 0; top: -5px; bottom: -5px; }
    button:active:not(:disabled) { border-radius: calc(var(--_h) * 0.22); transition: transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy), border-radius var(--dt-spring-press-ms) var(--dt-spring-press); }
    :host([selected]) button { background: var(--dt-accent); color: var(--dt-on-accent); box-shadow: inset 0 0 0 1px var(--dt-accent); border-radius: calc(var(--_h) * 0.28); }
    :host([disabled]) button { opacity: 0.45; }
    .lead { display: inline-flex; transition: transform var(--dt-spring-springy-ms) var(--dt-spring-springy), margin var(--dt-spring-springy-ms) var(--dt-spring-springy); }
    .lead.check { transform: scale(0) rotate(-90deg); margin-right: -22px; }
    :host([selected]) .lead.check { transform: none; margin-right: 0; }
  `;

  render() {
    this.shadowRoot.innerHTML = `<button class="state press" part="control"><span class="lead"></span><slot></slot></button>`;
    this._btn = this.$('button');
    this._btn.addEventListener('click', (e) => {
      if (this.bool('disabled')) return e.stopImmediatePropagation();
      if (this.hasAttribute('static')) return;
      this.toggleAttribute('selected');
      tick();
      this.emit('change', { selected: this.selected });
    });
    this.update();
  }

  update() {
    const own = this.getAttribute('icon');
    const lead = this.$('.lead');
    // Without an icon, a check pops in on selection; with one, the icon becomes the check.
    lead.className = own ? 'lead' : 'lead check';
    lead.innerHTML = own && !this.selected ? icon(own) : icon('dt-check');
    this._btn.setAttribute('aria-pressed', String(this.selected));
    this._btn.disabled = this.bool('disabled');
  }

  get selected() {
    return this.bool('selected');
  }
  set selected(v) {
    this.toggleAttribute('selected', !!v);
  }
}

/**
 * <dt-switch> On/off. A small hollow thumb when off grows into a filled disc carrying a check when
 * on, and swells further while held. Attributes: checked, disabled, label. Fires `change`.
 */
export class DtSwitch extends DtElement {
  static observedAttributes = ['checked', 'disabled', 'label'];
  static delegatesFocus = true;
  static styles = /* css */ `
    :host { display: inline-grid; place-items: center; width: 60px; height: var(--dt-size-min-touch); vertical-align: middle; }
    button { position: relative; width: 54px; height: 32px; border-radius: 16px;
      background: var(--dt-high); box-shadow: inset 0 0 0 2px var(--dt-hairline-strong);
      transition: background-color var(--dt-spring-snappy-ms) ease, box-shadow var(--dt-spring-snappy-ms) ease; }
    .thumb { position: absolute; top: 50%; left: 16px; width: 16px; height: 16px; border-radius: 50%;
      background: var(--dt-text-tertiary); transform: translate(-50%, -50%);
      display: grid; place-items: center; color: var(--dt-accent); --_icon: 14px;
      transition: left var(--dt-spring-springy-ms) var(--dt-spring-springy), width var(--dt-spring-springy-ms) var(--dt-spring-springy),
        height var(--dt-spring-springy-ms) var(--dt-spring-springy), background-color var(--dt-spring-snappy-ms) ease; }
    .thumb svg { opacity: 0; transform: scale(0.6); transition: opacity 160ms ease, transform var(--dt-spring-springy-ms) var(--dt-spring-springy); stroke-dasharray: 22; stroke-dashoffset: 22; }
    :host([checked]) button { background: var(--dt-accent); box-shadow: inset 0 0 0 2px var(--dt-accent); }
    :host([checked]) .thumb { left: 38px; width: 24px; height: 24px; background: var(--dt-on-accent); }
    :host([checked]) .thumb svg { opacity: 1; transform: none; stroke-dashoffset: 0; transition: opacity 160ms ease 120ms, transform var(--dt-spring-springy-ms) var(--dt-spring-springy), stroke-dashoffset 260ms ease 140ms; }
    button:active:not(:disabled) .thumb { width: 20px; height: 20px; transition: width var(--dt-spring-press-ms) var(--dt-spring-press), height var(--dt-spring-press-ms) var(--dt-spring-press), left var(--dt-spring-springy-ms) var(--dt-spring-springy); }
    :host([checked]) button:active:not(:disabled) .thumb { width: 28px; height: 28px; }
    :host([disabled]) button { opacity: 0.4; }
  `;

  render() {
    this.shadowRoot.innerHTML = `<button role="switch" part="control"><span class="thumb">${icon('dt-check')}</span></button>`;
    this._btn = this.$('button');
    this._btn.addEventListener('click', () => {
      if (this.bool('disabled')) return;
      this.toggleAttribute('checked');
      tick();
      this.emit('change', { checked: this.checked });
    });
    this.update();
  }

  update() {
    this._btn.setAttribute('aria-checked', String(this.checked));
    this._btn.disabled = this.bool('disabled');
    const label = this.getAttribute('label');
    label ? this._btn.setAttribute('aria-label', label) : this._btn.removeAttribute('aria-label');
  }

  get checked() {
    return this.bool('checked');
  }
  set checked(v) {
    this.toggleAttribute('checked', !!v);
  }
}

/**
 * <dt-checkbox> The round selection box used for multi-select lists.
 * Attributes: checked, disabled, label. Fires `change`.
 */
export class DtCheckbox extends DtElement {
  static observedAttributes = ['checked', 'disabled', 'label'];
  static delegatesFocus = true;
  static styles = /* css */ `
    :host { display: inline-grid; place-items: center; width: var(--dt-size-min-touch); height: var(--dt-size-min-touch); vertical-align: middle; }
    button { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; --_icon: 16px;
      color: var(--dt-on-accent); background: transparent; box-shadow: inset 0 0 0 1px var(--dt-hairline-strong);
      transition: background-color var(--dt-spring-snappy-ms) ease, box-shadow var(--dt-spring-snappy-ms) ease, transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy); --_press: 0.86; }
    button svg { transform: scale(0); transition: transform var(--dt-spring-springy-ms) var(--dt-spring-springy); }
    :host([checked]) button { background: var(--dt-accent); box-shadow: inset 0 0 0 1px var(--dt-accent); }
    :host([checked]) button svg { transform: none; }
    :host([disabled]) button { opacity: 0.4; }
  `;

  render() {
    this.shadowRoot.innerHTML = `<button role="checkbox" class="press" part="control">${icon('dt-check')}</button>`;
    this._btn = this.$('button');
    this._btn.addEventListener('click', () => {
      if (this.bool('disabled')) return;
      this.toggleAttribute('checked');
      tick();
      this.emit('change', { checked: this.checked });
    });
    this.update();
  }

  update() {
    this._btn.setAttribute('aria-checked', String(this.checked));
    this._btn.disabled = this.bool('disabled');
    const label = this.getAttribute('label');
    label ? this._btn.setAttribute('aria-label', label) : this._btn.removeAttribute('aria-label');
  }

  get checked() {
    return this.bool('checked');
  }
  set checked(v) {
    this.toggleAttribute('checked', !!v);
  }
}

/**
 * <dt-segmented> A connected button group: segments sized to their labels, joined by small gaps.
 * The ends are round, the joins are tight, and the selected segment springs fully round and fills.
 *
 * Attributes: items ("Songs, Videos, Channels"), value (selected index), badges ("0, 3, 0"). Fires `change`.
 */
export class DtSegmented extends DtElement {
  static observedAttributes = ['items', 'value', 'badges'];
  static styles = /* css */ `
    :host { display: block; }
    .row { display: flex; gap: 3px; height: var(--dt-size-min-touch); }
    button {
      --_press: var(--dt-press-scale-chip);
      position: relative; min-width: 0; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      font: var(--dt-type-button); letter-spacing: var(--dt-type-button-tracking); white-space: nowrap;
      color: var(--dt-text-secondary); background: var(--dt-surface); box-shadow: inset 0 0 0 1px var(--dt-hairline);
      border-radius: 8px;
      transition:
        flex-grow var(--dt-spring-springy-ms) var(--dt-spring-springy),
        border-radius var(--dt-spring-springy-ms) var(--dt-spring-springy),
        transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy),
        background-color var(--dt-spring-snappy-ms) ease, color var(--dt-spring-snappy-ms) ease, box-shadow var(--dt-spring-snappy-ms) ease;
    }
    button:first-child { border-top-left-radius: 24px; border-bottom-left-radius: 24px; }
    button:last-child { border-top-right-radius: 24px; border-bottom-right-radius: 24px; }
    button[aria-selected="true"] { border-radius: 24px; background: var(--dt-accent); color: var(--dt-on-accent); box-shadow: inset 0 0 0 1px var(--dt-accent); }
    .badge { font: var(--dt-type-mono-small); letter-spacing: var(--dt-type-mono-small-tracking); color: var(--dt-accent); }
    button[aria-selected="true"] .badge { color: var(--dt-on-accent); }
    .label { overflow: hidden; text-overflow: ellipsis; }
  `;

  render() {
    this.shadowRoot.innerHTML = `<div class="row" role="tablist" part="group"></div>`;
    this._row = this.$('.row');
    this._row.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const i = +b.dataset.i;
      if (i !== this.value) {
        tick();
        this.value = i;
        this.emit('change', { value: i, label: this.items[i] });
      }
    });
    this._row.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      const i = (this.value + d + this.items.length) % this.items.length;
      this.value = i;
      this._row.children[i].focus();
      this.emit('change', { value: i, label: this.items[i] });
    });
    this.update('items');
  }

  get items() {
    return (this.getAttribute('items') || '').split(',').map((s) => s.trim()).filter(Boolean);
  }
  get value() {
    return this.num('value', 0);
  }
  set value(v) {
    this.setAttribute('value', v);
  }

  update(name) {
    const items = this.items;
    const badges = (this.getAttribute('badges') || '').split(',').map((s) => parseInt(s, 10) || 0);
    if (name === 'items' || name === 'badges' || this._row.children.length !== items.length) {
      this._row.innerHTML = items
        .map((label, i) => `<button class="state press" role="tab" data-i="${i}" part="segment"><span class="label">${esc(label)}</span>${badges[i] > 0 ? `<span class="badge">${badges[i]}</span>` : ''}</button>`)
        .join('');
    }
    // Longer labels get proportionally more room, so none of them has to shrink.
    [...this._row.children].forEach((b, i) => {
      const active = i === this.value;
      b.setAttribute('aria-selected', String(active));
      b.tabIndex = active ? 0 : -1;
      b.style.flexGrow = items[i].length + 5 + (active ? 2 : 0);
      b.style.flexBasis = '0';
    });
  }
}

customElements.define('dt-chip', DtChip);
customElements.define('dt-switch', DtSwitch);
customElements.define('dt-checkbox', DtCheckbox);
customElements.define('dt-segmented', DtSegmented);
