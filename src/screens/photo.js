/* Screen 3 · Add the recipient's photo — the existing add-photo layout. */

import { el, $, esc, wait } from '../ui/dom.js';
import { appbar, backBtn, btn, displayHeading } from '../ui/components.js';
import { icons } from '../ui/icons.js';
import { SHOWCASE } from '../data.js';
import { store } from '../state.js';
import { back, go } from '../router.js';

export default function photo() {
  /* This screen follows straight on from typing the name, so it addresses the
     recipient by it rather than as "their". Poss is the sentence-start form. */
  const poss = store.possessive;
  const Poss = poss[0].toUpperCase() + poss.slice(1);

  const node = el(`
    <div class="screen addphoto">
      ${appbar({ left: backBtn() })}

      <div class="screen__scroll addphoto__body">
        <div class="addphoto__head">
          ${displayHeading(`Add ${poss} photo`, { lg: true, left: true })}
          <p class="addphoto__sub">
            Add a full-body photo so the generations reflect ${esc(poss)} true shape.
          </p>
        </div>

        <div class="examples">
          <figure class="ex ex--bad">
            <div class="ex__img">
              <img src="${SHOWCASE.exampleBad}" alt="Face-only photo">
              <span class="ex__badge">${icons.close}</span>
            </div>
            <figcaption>Bad example</figcaption>
          </figure>
          <figure class="ex ex--good">
            <div class="ex__img">
              <img src="${SHOWCASE.exampleGood}" alt="Full-body photo">
              <span class="ex__badge">${icons.check}</span>
            </div>
            <figcaption>Good example</figcaption>
          </figure>
        </div>
      </div>

      <div class="screen__dock">
        <p class="privacy">
          <i>${icons.lock}</i>
          ${esc(Poss)} photo stays private &amp; is only used to generate looks.
        </p>
        ${btn('<span class="btn__spin" aria-hidden="true"></span>Upload photo', { act: 'upload' })}
      </div>
    </div>`);

  /* A spinner rides beside the label while the upload settles. The label
     itself never changes, so the button holds its width and the whole thing
     reads as one action rather than a screen-wide event. */
  const pick = async (source, button) => {
    if (button.classList.contains('is-busy')) return;   // no double-submit
    button.classList.add('is-busy');
    button.setAttribute('aria-busy', 'true');
    /* Not `disabled` — that would swap in the greyed-out disabled styling and
       the button would visibly change colour just to show a spinner. */
    await wait(750);
    store.recipient.photo = source;
    go('analysis', {}, { transition: 'cross' });
  };

  $(node, '[data-act=upload]').addEventListener('click', ev => pick('uploaded', ev.currentTarget));
  $(node, '[data-act=back]').addEventListener('click', () => back());

  return node;
}
