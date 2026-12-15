import { DtElement, icon, esc } from '../core/element.js';

/**
 * <dt-text-field> A capsule field. Focus lifts it a surface step and draws a 2px accent ring; a
 * clear button appears once there is text.
 *
 * Attributes: placeholder, value, icon (leading), type, name, disabled, enterkeyhint.
 * Events: `input` (native, bubbles from the inner field), `change`, `submit` (Enter), `clear`.
 */
export class DtTextField extends DtElement {
  static observedAttributes = ['placeholder', 'value', 'icon', 'type', 'disabled', 'enterkeyhint'];
  static delegatesFocus = true;
  static formAssociated = true;
  static styles = /* css */ `
    :host { display: block; }
    label {
      display: flex; align-items: center; gap: 10px; height: var(--dt-size-field);
      padding: 0 2px 0 18px; border-radius: calc(var(--dt-size-field) / 2);
      background: var(--dt-surface); box-shadow: inset 0 0 0 1px var(--dt-hairline);
      color: var(--dt-text-tertiary); --_icon: 19px; cursor: text;
      transition: background-color var(--dt-spring-snappy-ms) ease, box-shadow var(--dt-spring-snappy-ms) var(--dt-spring-snappy);
    }
    label:focus-within { background: var(--dt-raised); box-shadow: inset 0 0 0 2px var(--dt-accent); }
    input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: none; padding: 0;
      font: var(--dt-type-body); color: var(--dt-text); caret-color: var(--dt-accent); }
    input::placeholder { color: var(--dt-text-tertiary); }
    input::-webkit-search-cancel-button { display: none; }
    .clear { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; color: var(--dt-text-secondary); --_icon: 18px; }
    .spacer { width: 12px; flex: none; }
    :host([disabled]) label { opacity: 0.5; pointer-events: none; }
  `;

  render() {
    this.shadowRoot.innerHTML = `
      <label part="field"><span class="lead"></span>
        <input part="input">
        <button class="clear state" type="button" aria-label="Clear text" hidden>${icon('dt-close')}</button><span class="spacer"></span>
      </label>`;
    this._input = this.$('input');
    this._clear = this.$('.clear');
    this._internals = this.attachInternals?.();
    this._input.addEventListener('input', () => this._sync());
    this._input.addEventListener('change', () => this.emit('change', { value: this.value }));
    this._input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.emit('submit', { value: this.value });
    });
    this._clear.addEventListener('click', () => {
      this.value = '';
      this._input.focus();
      this._input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.emit('clear');
    });
    this.update();
  }

  _sync() {
    const has = this._input.value.length > 0;
    this._clear.hidden = !has;
    this.$('.spacer').hidden = has;
    this._internals?.setFormValue?.(this._input.value);
  }

  update(name) {
    const i = this._input;
    i.placeholder = this.getAttribute('placeholder') || '';
    i.setAttribute('aria-label', this.getAttribute('placeholder') || this.getAttribute('label') || '');
    i.type = this.getAttribute('type') || 'text';
    i.disabled = this.bool('disabled');
    i.enterKeyHint = this.getAttribute('enterkeyhint') || '';
    if (name === undefined || name === 'value') i.value = this.getAttribute('value') || '';
    this.$('.lead').innerHTML = icon(this.getAttribute('icon'));
    this._sync();
  }

  get value() {
    return this._input ? this._input.value : this.getAttribute('value') || '';
  }
  set value(v) {
    if (this._input) {
      this._input.value = v;
      this._sync();
    } else this.setAttribute('value', v);
  }

  focus() {
    this._input?.focus();
  }
}

customElements.define('dt-text-field', DtTextField);
