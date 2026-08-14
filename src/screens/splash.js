/* Screen 1 · Splash — full-bleed hero, editorial headline, cream CTA.
   Same content and same single action as before. */

import { el, $ } from '../ui/dom.js';
import { btn, displayHeading } from '../ui/components.js';
import { SHOWCASE } from '../data.js';
import { go } from '../router.js';

export default function splash() {
  const node = el(`
    <div class="screen splash">
      <img class="splash__hero" src="${SHOWCASE.splash}" alt="A look rendered on someone">
      <span class="splash__scrim"></span>
      <span class="splash__wash"></span>

      <div class="splash__content enter">
        ${displayHeading('Now style your loved ones too with glance', { lg: true, left: true })}
        <p class="splash__sub">
          Choose the moment, set the mood, and let us create the perfect
          look for them.
        </p>
        <div class="splash__cta">
          ${btn('Get started', { variant: 'light', act: 'start' })}
        </div>
      </div>
    </div>`);

  $(node, '[data-act=start]').addEventListener('click', () => go('who', {}, { transition: 'dissolve' }));
  return node;
}
