/* Screen 4 · What we got from their photo.

   Their crop beside the detected attributes, then the occasion and mood
   pickers that brief the generation. */

import { el, $, $$, esc, stagger } from '../ui/dom.js';
import { appbar, backBtn, btn, displayHeading, chipRow } from '../ui/components.js';
import { moveInto } from '../ui/morph.js';
import { OCCASIONS, MOODS, TRAITS, SHOWCASE } from '../data.js';
import { store } from '../state.js';
import { back, go } from '../router.js';

export default function analysis() {
  const r = store.recipient;

  const node = el(`
    <div class="screen analysis">
      ${appbar({ left: backBtn() })}

      <div class="screen__scroll analysis__body">
        <div class="analysis__head">
          ${displayHeading(`Here's what I got from ${store.possessive} photo`,
                           { lg: true, left: true })}
        </div>

        <!-- The read: their crop on the left, what we detected as a numbered
             spec list on the right. Same traits, same order — only the form. -->
        <div class="read">
          <figure class="read__shot">
            <img src="${SHOWCASE.recipient}" alt="${esc(store.firstName)}'s photo">
          </figure>
          <ul class="read__list">
            ${TRAITS.map((t, i) => `
              <li class="trait">
                <span class="trait__i">${String(i + 1).padStart(2, '0')}</span>
                <span class="trait__t">${esc(t)}</span>
              </li>`).join('')}
          </ul>
        </div>

        <div class="analysis__ask">
          <div class="who__group">
            <span class="field__label">Occasion</span>
            ${chipRow('occasion', OCCASIONS, r.occasion)}
          </div>
          <div class="who__group">
            <span class="field__label">Mood</span>
            ${chipRow('mood', MOODS, r.mood)}
          </div>
        </div>
      </div>

      <div class="screen__dock">
        ${btn('Continue', { act: 'go', disabled: true })}
      </div>
    </div>`);

  const cta = $(node, '[data-act=go]');
  const sync = () => { cta.disabled = !(r.occasion && r.mood); };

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

  stagger($$(node, '.trait'), 110, 6);

  $(node, '[data-act=back]').addEventListener('click', () => back());
  /* Their photo is the one thing both screens share, so it travels while
     everything else swaps: this screen's findings dissolve away, the
     generating screen's copy resolves in, and the crop moves between the two
     positions. The flight is given the dissolve's own duration so the
     photograph lands exactly as the new screen finishes arriving. */
  cta.addEventListener('click', () => {
    moveInto(
      $(node, '.read__shot'),
      async () => {
        /* settle:false so the flight starts alongside the dissolve rather
           than after it. */
        const entry = await go('generating', {}, { transition: 'dissolve', settle: false });
        return entry ? entry.node : null;
      },
      '.gen__avatar',
      640,
    );
  });

  sync();
  return node;
}
