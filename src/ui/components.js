/* Shared Glance building blocks. Design language is unchanged — only the
   serif face and its casing differ. */

import { icons } from './icons.js';
import { esc } from './dom.js';

export const sparkle = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.6c.7 5.5 4.9 9.7 10.4 10.4C16.9 12.7 12.7 16.9 12 22.4 11.3 16.9 7.1 12.7 1.6 12 7.1 11.3 11.3 7.1 12 1.6z"/></svg>`;

export const gbtn = (icon, opts = {}) => `
  <button class="gbtn ${opts.sm ? 'gbtn--sm' : ''} ${opts.cls || ''}"
          data-act="${opts.act || ''}" aria-label="${opts.label || opts.act || 'button'}">${icons[icon]}</button>`;

export const appbar = ({ left = '', center = '', right = '', bordered = false } = {}) => `
  <header class="appbar ${bordered ? 'appbar--bordered' : ''}">
    ${left || '<span style="width:44px"></span>'}
    <div class="appbar__center">${center}</div>
    ${right || '<span style="width:44px"></span>'}
  </header>`;

export const backBtn = () => gbtn('back', { act: 'back', label: 'Back' });

/* ---- Buttons ---- */
export const btn = (label, { variant = 'primary', act = '', disabled = false, cls = '' } = {}) => `
  <button class="btn btn--${variant} ${cls}" data-act="${act}" ${disabled ? 'disabled' : ''}>${label}</button>`;

/* ---- Serif heading: Baskerville, sentence case ---- */
export const displayHeading = (text, { lg = false, left = false } = {}) =>
  `<h2 class="h-display ${lg ? 'h-display--lg' : ''} ${left ? 'h-display--left' : ''}">${esc(text)}</h2>`;

/* ---- Match badges ---- */
export const badgeFor = m =>
  m === 'exact'     ? '<span class="badge badge--exact">EXACT</span>'
: m === 'similar90' ? '<span class="badge badge--similar">90% SIMILAR</span>'
: m === 'similar80' ? '<span class="badge badge--alt">80% SIMILAR</span>' : '';

/* ---- Single-select chips ---- */
export const chipRow = (name, options, selected = '') => `
  <div class="chips" data-chips="${name}">
    ${options.map(o => `
      <button type="button" class="chip ${o === selected ? 'is-picked' : ''}"
              data-value="${esc(o)}">${esc(o)}</button>`).join('')}
  </div>`;

/* ---- Field ---- */
export const field = (label, { name = '', placeholder = '', value = '' } = {}) => `
  <label class="field">
    <span class="field__label">${esc(label)}</span>
    <input class="field__input" name="${name}" type="text" value="${esc(value)}"
           placeholder="${esc(placeholder)}" autocomplete="off" enterkeyhint="next">
  </label>`;
