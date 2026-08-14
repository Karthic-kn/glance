/* Screen 5 · Generating — the existing generation screen, showing the
   recipient inside the purple ring. Auto-advances to the landing feed. */

import { el, $, esc, wait } from '../ui/dom.js';
import { btn, displayHeading, sparkle } from '../ui/components.js';
import { countdown } from '../ui/timer.js';
import { SHOWCASE } from '../data.js';
import { store } from '../state.js';
import { replace, toast } from '../router.js';

export default function generating() {

  const node = el(`
    <div class="screen gen">
      <!-- No app bar: nothing here is navigable while a generation runs, and
           an empty header would only be top padding pretending to be chrome. -->
      <div class="gen__body">
        <p class="gen__timer"><i class="gen__star">${sparkle}</i><span data-gentime>01:27</span></p>

        ${displayHeading(`Generating ${store.possessive} looks…`)}

        <!-- The AI moment is carried by a scan sweeping the crop, not by a
             glowing ring — same portrait language as every other screen. -->
        <!-- The orbit sits OUTSIDE the crop: the crop clips its own contents,
             so a glow drawn inside it could never reach the border. -->
        <div class="gen__frame">
          <span class="gen__orbit" aria-hidden="true"></span>
          <div class="gen__avatar">
            <img src="${SHOWCASE.recipient}" alt="">
            <span class="gen__scan"></span>
          </div>
        </div>

        <h2 class="gen__saved">I've saved your inputs</h2>
        <p class="gen__sub">I'm crafting ${esc(store.possessive)} shopping feed and it'll be ready shortly</p>
      </div>

      <div class="screen__dock">
        ${btn('Notify me when ready', { variant: 'secondary', act: 'notify' })}
      </div>
    </div>`);

  countdown(node, $(node, '[data-gentime]'), 87);

  $(node, '[data-act=notify]').addEventListener('click', () =>
    toast(`We'll notify you when ${store.possessive} looks are ready`));

  (async () => {
    await wait(4000);
    if (node.isConnected) replace('landing', {}, { transition: 'fade' });
  })();

  return node;
}
