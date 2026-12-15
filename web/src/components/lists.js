import { DtElement, icon, esc } from '../core/element.js';
import { pickMark, maskUrl } from '../core/shapes.js';
import './dither.js';
import './buttons.js';

/**
 * <dt-section-header> A section title marked by its own little shape, with an optional count and
 * a text action. Attributes: label, count, action (label; fires `action`), shape (default: picked from label).
 */
export class DtSectionHeader extends DtElement {
  static observedAttributes = ['label', 'count', 'action', 'shape'];
  static styles = /* css */ `
    :host { display: flex; align-items: center; min-height: var(--dt-size-min-touch); padding: 0 8px 0 20px; gap: 12px; }
    h2 { margin: 0; font: var(--dt-type-title); letter-spacing: var(--dt-type-title-tracking); color: var(--dt-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .count { font: var(--dt-type-mono-small); letter-spacing: var(--dt-type-mono-small-tracking); color: var(--dt-accent); background: var(--dt-accent-wash); padding: 2px 8px; border-radius: 99px; margin-left: -4px; }
    .grow { flex: 1; }
  `;
  render() {
    this.update();
  }
  update() {
    const label = this.getAttribute('label') || '';
    const count = this.getAttribute('count');
    const action = this.getAttribute('action');
    this.shadowRoot.innerHTML = `
      <dt-shape name="${esc(this.getAttribute('shape') || pickMark(label))}" size="18"></dt-shape>
      <h2 part="label">${esc(label)}</h2>
      ${count ? `<span class="count">${esc(count)}</span>` : ''}
      <span class="grow"></span>
      <slot></slot>
      ${action ? `<dt-button variant="text" compact>${esc(action)}</dt-button>` : ''}`;
    this.shadowRoot.querySelector('dt-button')?.addEventListener('click', () => this.emit('action'));
  }
}

/**
 * <dt-artwork> An image frame. Before (or without) the image it shows a faint dither texture and a
 * fallback glyph; when the image arrives it develops in Bayer order.
 *
 * Attributes: src, alt, shape (tile | circle | square | any shape name; default tile), icon (fallback glyph).
 * Size it with CSS (default 52px square).
 */
export class DtArtwork extends DtElement {
  static observedAttributes = ['src', 'alt', 'shape', 'icon'];
  static styles = /* css */ `
    :host { display: inline-block; width: 52px; height: 52px; position: relative; overflow: hidden; flex: none;
      border-radius: var(--dt-radius-s); background: var(--dt-raised); color: var(--dt-text-tertiary); vertical-align: middle; }
    :host([shape="circle"]) { border-radius: 50%; }
    :host([shape="square"]) { border-radius: 0; }
    dt-texture { position: absolute; inset: 0; }
    .fallback { position: absolute; inset: 0; display: grid; place-items: center; --_icon: 36%; }
    .fallback .icon { font-size: calc(min(var(--_w, 52px), 100%) * 0.36); width: auto; height: auto; }
    dt-reveal, img { position: absolute; inset: 0; width: 100%; height: 100%; }
    img { object-fit: cover; display: block; }
  `;
  render() {
    this.shadowRoot.innerHTML = `<dt-texture density="0.16"></dt-texture><div class="fallback"></div><dt-reveal hidden><img alt=""></dt-reveal>`;
    this._img = this.$('img');
    this._reveal = this.$('dt-reveal');
    this._img.addEventListener('load', () => {
      this._reveal.hidden = false;
      this.$('.fallback').hidden = true;
      this._reveal.play();
    });
    this._img.addEventListener('error', () => {
      this._reveal.hidden = true;
      this.$('.fallback').hidden = false;
    });
    new ResizeObserver(() => this.style.setProperty('--_w', `${this.clientWidth}px`)).observe(this);
    this.update();
  }
  update() {
    const shape = this.getAttribute('shape');
    if (shape && !['tile', 'circle', 'square'].includes(shape)) {
      const m = `${maskUrl(shape)} center / 100% 100% no-repeat`;
      this.style.setProperty('-webkit-mask', m);
      this.style.setProperty('mask', m);
      this.style.borderRadius = '0';
    } else {
      this.style.removeProperty('-webkit-mask');
      this.style.removeProperty('mask');
      this.style.removeProperty('border-radius');
    }
    this.$('.fallback').innerHTML = icon(this.getAttribute('icon') || 'music_note');
    const src = this.getAttribute('src');
    this._img.alt = this.getAttribute('alt') || '';
    if (src && this._img.getAttribute('src') !== src) {
      this._reveal.hidden = true;
      this._img.src = src;
    } else if (!src) {
      this._img.removeAttribute('src');
      this._reveal.hidden = true;
      this.$('.fallback').hidden = false;
    }
  }
}

/**
 * <dt-list-item> A row: leading media, a headline with supporting text and mono meta, trailing controls.
 *
 * Attributes: headline, supporting, meta, interactive (tappable row), selected (accent wash), current (accent headline).
 * Slots: leading, trailing, and the default slot (extra content under the text, e.g. a dt-progress).
 */
export class DtListItem extends DtElement {
  static observedAttributes = ['headline', 'supporting', 'meta', 'interactive', 'selected', 'current'];
  static delegatesFocus = true;
  static styles = /* css */ `
    :host { display: block; }
    .row { --_press: var(--dt-press-scale-row); display: flex; align-items: center; gap: 14px; padding: 9px 8px 9px 20px; min-height: 56px; background: transparent; width: 100%; text-align: left; color: var(--dt-text); transition: background-color var(--dt-spring-snappy-ms) ease, transform var(--dt-spring-snappy-ms) var(--dt-spring-snappy); }
    :host([selected]) .row { background: var(--dt-accent-wash); }
    .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .headline { font: var(--dt-type-body-strong); letter-spacing: var(--dt-type-body-strong-tracking); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    :host([current]) .headline { color: var(--dt-accent); }
    .sub { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
    .supporting { font: var(--dt-type-small); color: var(--dt-text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 0 1 auto; }
    .meta { font: var(--dt-type-mono-small); letter-spacing: var(--dt-type-mono-small-tracking); color: var(--dt-text-tertiary); white-space: nowrap; }
    ::slotted([slot="trailing"]) { flex: none; }
    ::slotted([slot="leading"]) { flex: none; }
  `;
  render() {
    this.update();
  }
  update() {
    const interactive = this.bool('interactive');
    const tag = interactive ? 'button' : 'div';
    const s = this.getAttribute('supporting');
    const m = this.getAttribute('meta');
    this.shadowRoot.innerHTML = `
      <${tag} class="row ${interactive ? 'state press' : ''}" part="row">
        <slot name="leading"></slot>
        <div class="text">
          <div class="headline" part="headline">${esc(this.getAttribute('headline') || '')}</div>
          ${s || m ? `<div class="sub">${s ? `<span class="supporting">${esc(s)}</span>` : ''}${m ? `<span class="meta">${esc(m)}</span>` : ''}</div>` : ''}
          <slot></slot>
        </div>
        <slot name="trailing"></slot>
      </${tag}>`;
  }
}

/**
 * <dt-empty-state> An illustration held in two outlined shapes turning opposite ways, a title, a
 * line of explanation and an optional action. Attributes: kind (illustration), headline, body, action (fires `action`).
 */
export class DtEmptyState extends DtElement {
  static observedAttributes = ['kind', 'headline', 'body', 'action'];
  static styles = /* css */ `
    :host { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 36px 32px; }
    .art { position: relative; width: 196px; height: 196px; display: grid; place-items: center; }
    .art > * { grid-area: 1 / 1; }
    .outer { width: 196px; height: 196px; color: var(--dt-hairline-strong); }
    .inner { width: 168px; height: 168px; color: color-mix(in srgb, var(--dt-accent) 35%, transparent); }
    h3 { margin: 22px 0 8px; font: var(--dt-type-headline); letter-spacing: var(--dt-type-headline-tracking); color: var(--dt-text); }
    p { margin: 0; max-width: 300px; font: var(--dt-type-body); color: var(--dt-text-secondary); }
    dt-button { margin-top: 22px; }
  `;
  render() {
    this.update();
  }
  update() {
    const action = this.getAttribute('action');
    this.shadowRoot.innerHTML = `
      <div class="art">
        <dt-shape class="outer" name="cookie12" outline="1.5" spin="30"></dt-shape>
        <dt-shape class="inner" name="clover8" outline="1.5" spin="22" reverse></dt-shape>
        <dt-illustration kind="${esc(this.getAttribute('kind') || 'disc')}" size="120"></dt-illustration>
      </div>
      <h3>${esc(this.getAttribute('headline') || '')}</h3>
      <p>${esc(this.getAttribute('body') || '')}<slot></slot></p>
      ${action ? `<dt-button variant="tonal">${esc(action)}</dt-button>` : ''}`;
    this.shadowRoot.querySelector('dt-button')?.addEventListener('click', () => this.emit('action'));
  }
}

customElements.define('dt-section-header', DtSectionHeader);
customElements.define('dt-artwork', DtArtwork);
customElements.define('dt-list-item', DtListItem);
customElements.define('dt-empty-state', DtEmptyState);
