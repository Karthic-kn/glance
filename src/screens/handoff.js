/* Screen 7 · Handoff — reached only via Send. Auto-returns to 6b.

   The recipient responds on their own device; in this sender-only build
   that round trip is simulated and always resolves to approved. */

import { el, wait } from '../ui/dom.js';
import { displayHeading } from '../ui/components.js';
import { SHOWCASE } from '../data.js';
import { store } from '../state.js';
import { go, unwindTo } from '../router.js';

export default function handoff() {
  const name = store.firstName;

  const node = el(`
    <div class="screen handoff">
      <div class="handoff__body">
        <div class="handoff__avatar"><img src="${SHOWCASE.recipient}" alt=""></div>

        ${displayHeading(`Sent to ${name}`, { lg: true })}
        <p class="handoff__sub">They'll review on their phone before it's finalised.</p>

        <div class="handoff__dots"><span></span><span></span><span></span></div>
        <p class="handoff__note">Returns automatically</p>
      </div>
    </div>`);

  (async () => {
    await wait(3600);
    if (!node.isConnected) return;
    store.approved = true;
    store.comment = 'Love the jacket!';
    /* Drop the handoff and the pre-approval detail, then land on 6b. */
    unwindTo('landing');
    go('detail', {}, { transition: 'fade' });
  })();

  return node;
}
