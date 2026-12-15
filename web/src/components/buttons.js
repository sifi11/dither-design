import { DtElement, icon, esc } from '../core/element.js';

/**
 * <dt-button> The labelled button: a capsule, optionally led by an icon. It squares off a little
 * under the finger and springs back round on release.
 *
 * Attributes: variant (filled | tonal | outlined | text | danger), icon, compact, loading, disabled, full, type.
 */
export class DtButton extends DtElement {
  static observedAttributes = ['variant', 'icon', 'compact', 'loading', 'disabled'];
  static delegatesFocus = true;
  static formAssociated = true;
  static styles = /* css */ `
    :host { display: inline-flex; vertical-align: middle; align-items: center; min-height: var(--dt-size-min-touch); --_h: var(--dt-size-button); }
    :host([compact]) { --_h: var(--dt-size-button-compact); }
    :host([full]) { display: flex; }
    button {
      --_press: var(--dt-press-scale-button);
      --_icon: 18px;
      position: relative; flex: 1;
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      min-height: var(--_h); padding: 0 22px;
      border-radius: calc(var(--_h) / 2);
      font: var(--dt-type-button); letter-spacing: var(--dt-type-button-tracking); white-space: nowrap;
      background: var(--_bg); color: var(--_fg);
      box-shadow: inset 0 0 0 1px var(--_line);
      transition:
        transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy),
        border-radius var(--dt-spring-springy-ms) var(--dt-spring-springy),
        background-color var(--dt-spring-snappy-ms) ease, color var(--dt-spring-snappy-ms) ease;
    }
    /* The touch target is never smaller than 48px tall, whatever the capsule looks like. */
    button::before { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: max(100%, var(--dt-size-min-touch)); transform: translateY(-50%); }
    :host([compact]) button { padding: 0 16px; }
    button:active:not(:disabled) {
      border-radius: calc(var(--_h) * 0.24);
      transition:
        transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy),
        border-radius var(--dt-spring-press-ms) var(--dt-spring-press);
    }
    :host(:not([variant])) button, :host([variant="filled"]) button { --_bg: var(--dt-accent); --_fg: var(--dt-on-accent); --_line: transparent; }
    :host([variant="tonal"]) button { --_bg: var(--dt-raised); --_fg: var(--dt-text); --_line: var(--dt-hairline-strong); }
    :host([variant="outlined"]) button { --_bg: transparent; --_fg: var(--dt-text); --_line: var(--dt-hairline-strong); }
    :host([variant="text"]) button { --_bg: transparent; --_fg: var(--dt-accent); --_line: transparent; }
    :host([variant="danger"]) button { --_bg: var(--dt-raised); --_fg: var(--dt-danger); --_line: var(--dt-hairline-strong); }
    :host([disabled]:not([loading])) button { --_fg: color-mix(in srgb, var(--dt-text-tertiary) 55%, transparent); }
    :host([disabled]:not([loading]):not([variant])) button,
    :host([disabled]:not([loading])[variant="filled"]) button { --_bg: var(--dt-high); }
    dt-loading { --dt-loading-color: currentColor; }
  `;

  render() {
    this.shadowRoot.innerHTML = `<button class="state press" part="control"><span class="lead"></span><slot></slot></button>`;
    this._btn = this.$('button');
    this._btn.addEventListener('click', (e) => {
      if (this.bool('disabled') || this.bool('loading')) return e.stopImmediatePropagation();
      const form = this._internals?.form;
      if (form && this.getAttribute('type') === 'submit') form.requestSubmit();
    });
    try {
      this._internals = this.attachInternals();
    } catch {}
    this.update();
  }

  update() {
    const loading = this.bool('loading');
    this._btn.disabled = this.bool('disabled') || loading;
    if (loading) this._btn.setAttribute('aria-busy', 'true');
    else this._btn.removeAttribute('aria-busy');
    this.$('.lead').innerHTML = loading ? '<dt-loading size="18" label=""></dt-loading>' : icon(this.getAttribute('icon'));
  }
}

const SIZES = { s: [36, 18], m: [44, 22], l: [60, 32] };

/**
 * <dt-icon-button> The round button. Looks `size` wide but always answers to at least 48px.
 * Toggles square off while selected; every one squares off a little more under the finger.
 *
 * Attributes: icon, label (required: the accessible name), variant (standard | filled | tonal | outlined),
 * size (s | m | l), toggle, selected, disabled.
 */
export class DtIconButton extends DtElement {
  static observedAttributes = ['icon', 'label', 'variant', 'size', 'selected', 'disabled', 'toggle'];
  static delegatesFocus = true;
  static styles = /* css */ `
    :host { display: inline-grid; place-items: center; vertical-align: middle; min-width: var(--dt-size-min-touch); min-height: var(--dt-size-min-touch); --_d: 44px; --_icon: 22px; }
    button {
      --_press: var(--dt-press-scale-icon-button);
      position: relative; display: grid; place-items: center;
      width: var(--_d); height: var(--_d); border-radius: calc(var(--_d) / 2);
      background: var(--_bg, transparent); color: var(--_fg, var(--dt-text));
      box-shadow: inset 0 0 0 var(--_lw, 1px) var(--_line, transparent);
      transition:
        transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy),
        border-radius var(--dt-spring-springy-ms) var(--dt-spring-springy),
        background-color var(--dt-spring-snappy-ms) ease, color var(--dt-spring-snappy-ms) ease, box-shadow var(--dt-spring-snappy-ms) ease;
    }
    button::before { content: ''; position: absolute; width: max(100%, var(--dt-size-min-touch)); height: max(100%, var(--dt-size-min-touch)); }
    button:active:not(:disabled) {
      border-radius: calc(var(--_d) * 0.28);
      transition: transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy), border-radius var(--dt-spring-press-ms) var(--dt-spring-press);
    }
    :host([variant="filled"]) button { --_bg: var(--dt-accent); --_fg: var(--dt-on-accent); }
    :host([variant="tonal"]) button { --_bg: var(--dt-raised); --_line: var(--dt-hairline-strong); }
    :host([variant="outlined"]) button { --_line: var(--dt-hairline-strong); --_lw: 1.5px; }
    :host([selected]) button { --_bg: var(--dt-accent-wash); --_fg: var(--dt-accent); --_line: var(--dt-accent); --_fill: 1; border-radius: calc(var(--_d) * 0.3); }
    :host([disabled]) button { --_fg: color-mix(in srgb, currentColor 34%, transparent); color: color-mix(in srgb, var(--dt-text) 34%, transparent); }
    :host([disabled][variant="filled"]) button { --_bg: var(--dt-high); color: var(--dt-text-tertiary); }
  `;

  render() {
    this.shadowRoot.innerHTML = `<button class="state press" part="control"></button>`;
    this._btn = this.$('button');
    this._btn.addEventListener('click', (e) => {
      if (this.bool('disabled')) return e.stopImmediatePropagation();
      if (this.bool('toggle')) {
        this.toggleAttribute('selected');
        this.emit('change', { selected: this.bool('selected') });
      }
    });
    this.update();
  }

  update() {
    const [d, i] = SIZES[this.getAttribute('size')] || SIZES.m;
    this.style.setProperty('--_d', `${d}px`);
    this.style.setProperty('--_icon', `${i}px`);
    this._btn.innerHTML = icon(this.getAttribute('icon'));
    this._btn.setAttribute('aria-label', this.getAttribute('label') || this.getAttribute('icon') || '');
    this._btn.disabled = this.bool('disabled');
    if (this.bool('toggle')) this._btn.setAttribute('aria-pressed', String(this.bool('selected')));
    else this._btn.removeAttribute('aria-pressed');
  }

  get selected() {
    return this.bool('selected');
  }
  set selected(v) {
    this.toggleAttribute('selected', !!v);
  }
}

customElements.define('dt-button', DtButton);
customElements.define('dt-icon-button', DtIconButton);
