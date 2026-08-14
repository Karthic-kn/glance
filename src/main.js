import { initRouter, register, go } from './router.js';
import { initSheets } from './ui/sheet.js';

import splash     from './screens/splash.js';
import who        from './screens/who.js';
import photo      from './screens/photo.js';
import analysis   from './screens/analysis.js';
import generating from './screens/generating.js';
import landing    from './screens/landing.js';
import detail     from './screens/detail.js';

const stack   = document.getElementById('stack');
const overlay = document.getElementById('overlay-slot');

initRouter({ stack, overlay });
initSheets(overlay);

/* 1 Splash → 2 Who → 3 Photo → 4 Analysis → 5 Generating → 6 Landing → 7 Style+Buy
   Send no longer navigates: it schedules a reaction that lands wherever the
   user is 10s later. See reaction.js, and README.md for the whole flow. */
register('splash',     splash);
register('who',        who);
register('photo',      photo);
register('analysis',   analysis);
register('generating', generating);
register('landing',    landing);
register('detail',     detail);

go('splash', {}, { transition: 'none' });

/* Warm the feed's imagery in the background while the user is on the early,
   image-light screens, so nothing pops in when they reach the landing feed.
   Deferred to idle so it never competes with first paint. */
import('./data.js').then(({ allImageUrls }) =>
  import('./ui/preload.js').then(({ preloadImages }) => {
    const start = () => preloadImages(allImageUrls());
    (window.requestIdleCallback || (fn => setTimeout(fn, 200)))(start);
  }),
);
