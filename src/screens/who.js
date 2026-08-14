/* Screen 2 · Who — name, identity, relationship and the permission attestation.
   Occasion and mood are asked later, on the analysis screen. */

import { el, $, $$ } from '../ui/dom.js';
import { appbar, backBtn, btn, displayHeading, chipRow, field } from '../ui/components.js';
import { icons } from '../ui/icons.js';
import { IDENTITIES, RELATIONSHIPS } from '../data.js';
import { store } from '../state.js';
import { back, go } from '../router.js';

export default function who() {
  const r = store.recipient;

  const node = el(`
    <div class="screen who">
      ${appbar({ left: backBtn() })}

      <div class="screen__scroll who__body">
        <div class="who__head">
          ${displayHeading('Who are you styling?', { lg: true, left: true })}
          <p class="who__sub">
            Looks are generated on them, not on a stock model.
          </p>
        </div>

        <div class="who__form">
          ${field('Name', { name: 'name', placeholder: 'e.g. Meera', value: r.name })}

          <div class="who__group">
            <span class="field__label">Identified as</span>
            ${chipRow('identity', IDENTITIES, r.identity)}
          </div>

          <div class="who__group">
            <span class="field__label">Relationship</span>
            ${chipRow('relationship', RELATIONSHIPS, r.relationship)}
          </div>
        </div>
      </div>

      <div class="screen__dock">
        <button type="button" class="attest ${r.permission ? 'is-on' : ''}" data-attest>
          <span class="attest__box">${icons.check}</span>
          <span>By clicking, I accept that I have the permission to use this person's images</span>
        </button>
        ${btn('Continue', { act: 'go', disabled: true })}
      </div>
    </div>`);

  const nameInput = $(node, '[name=name]');
  const cta = $(node, '[data-act=go]');
  const attest = $(node, '[data-attest]');

  const sync = () => {
    cta.disabled = !(r.name.trim() && r.identity && r.relationship && r.permission);
  };

  nameInput.addEventListener('input', () => { r.name = nameInput.value; sync(); });

  $$(node, '[data-chips]').forEach(group => {
    const key = group.dataset.chips;
    group.addEventListener('click', ev => {
      const chip = ev.target.closest('.chip');
      if (!chip) return;
      const already = chip.classList.contains('is-picked');
      $$(group, '.chip').forEach(c => c.classList.remove('is-picked'));
      if (!already) { chip.classList.add('is-picked'); r[key] = chip.dataset.value; }
      else r[key] = '';
      sync();
    });
  });

  attest.addEventListener('click', () => {
    r.permission = !r.permission;
    attest.classList.toggle('is-on', r.permission);
    sync();
  });

  $(node, '[data-act=back]').addEventListener('click', () => back());
  cta.addEventListener('click', () => go('photo', {}, { transition: 'cross' }));

  sync();
  return node;
}
