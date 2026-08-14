/* Bottom sheet / modal — opaque, not frosted: it covers the screen, so blur
   would only read as haze. Currently used by the swap tray. */

import { el, $ } from './dom.js';

let slot = null;
export function initSheets(node) { slot = node; }

export function openSheet(markup, { dismissible = true, grip = true, solid = false, onClose } = {}) {
  const scrim = el(`
    <div class="scrim">
      <div class="sheet ${solid ? 'sheet--solid' : ''}" role="dialog" aria-modal="true">
        ${grip ? '<div class="sheet__grip"></div>' : ''}
        <div class="sheet__content"></div>
      </div>
    </div>`);

  const content = $(scrim, '.sheet__content');
  content.innerHTML = markup;
  slot.appendChild(scrim);

  const api = {
    node: scrim,
    content,
    /** Swap the sheet's contents in place (Connect state machine). */
    set(html) {
      content.style.transition = 'opacity .16s ease';
      content.style.opacity = '0';
      return new Promise(res => setTimeout(() => {
        content.innerHTML = html;
        content.style.opacity = '1';
        res(content);
      }, 160));
    },
    close() {
      if (scrim.classList.contains('is-closing')) return;
      scrim.classList.add('is-closing');
      setTimeout(() => { scrim.remove(); onClose && onClose(); }, 280);
    },
  };

  if (dismissible) {
    scrim.addEventListener('click', ev => { if (ev.target === scrim) api.close(); });
  }
  return api;
}
