/* Screen 5 · Landing — "Top picks" fanned deck.

   The cards fan like a hand of playing cards: each one is rotated a fixed
   step around a pivot BELOW the stack, so the arc, the sideways spread and
   the drop-off all fall out of a single rotate() — no hand-tuned offsets.

   Position is one continuous number, `base`. Card i sits at slot (i - base).
   Dragging moves `base` fractionally, so the whole fan tracks the finger and
   settles onto a whole slot when released. Nothing flies away. */

import { el, $, $$, esc } from '../ui/dom.js';
import { gbtn } from '../ui/components.js';
import { icons } from '../ui/icons.js';
import { expandInto } from '../ui/morph.js';
import { looksFor, coloursFor, picksFor, shotUrl, SHOWCASE } from '../data.js';
import { store } from '../state.js';
import { go, has, toast } from '../router.js';
import { presentOn, REACTION_TEXT, REACTION_EMOJI } from '../reaction.js';
import { reactionToast } from '../ui/reactoast.js';

const pad = n => String(n).padStart(2, '0');
const money = n => `₹${n.toLocaleString('en-IN')}`;

const SLOT_ANGLE = 6;      // degrees of rotation per slot: 0, ±6, ±12, …
const SLOT_SCALE = 0.06;   // how much each slot out shrinks
const SLOT_DIM   = 0.3;    // how much each slot out darkens
/* The fan wraps, so a card has to be invisible by the time it reaches the
   far side of the ring — otherwise it would visibly jump from one end of
   the fan to the other. Keep EDGE below half the deck size. */
const EDGE       = 1.9;    // slots past which a card is fully hidden
const DRAG_UNIT  = 150;    // px of travel that equals one slot
const COMMIT     = 0.22;   // fraction of a slot that commits to the next card
const TAP_SLOP   = 8;      // px within which a release counts as a tap

export default function landing() {
  const tabs = store.tabs();
  if (!store.activeTab || !tabs.includes(store.activeTab)) store.activeTab = tabs[0];

  /* One continuous feed: personalisation → top picks → colour → curation.
     Everything below scrolls together, so the header and tabs travel with
     the content rather than pinning a chrome bar over it. */
  const node = el(`
    <div class="screen landing">
      <div class="screen__scroll landing__feed">
        <header class="landing__bar">
          <h1 class="landing__who">Style for ${esc(store.firstName)}</h1>
          ${gbtn('bell', { act: 'alerts', sm: true, label: 'Notifications' })}
        </header>

        <!-- The divider and the active tab's outline are ONE stroked path,
             so there is no join anywhere along it. See navPath(). -->
        <div class="tabrow" data-tabs>
          <div class="tabrow__track">
            <svg class="tabnav" data-shape aria-hidden="true" focusable="false">
              <path data-navpath fill="none" vector-effect="non-scaling-stroke"></path>
            </svg>
            ${tabs.map(t => `
              <button class="tab ${t === store.activeTab ? 'is-on' : ''}" data-tab="${esc(t)}">${esc(t)}</button>
            `).join('')}
          </div>
        </div>

        <h2 class="feed__title">Top picks</h2>

        <div class="fan" data-fan>
          <div class="fan__stage" data-stage></div>
        </div>

        <div class="fan__foot">
          <div class="fan__dots" data-dots></div>
        </div>

        <!-- Both sections below are filled by paint(), because the style tab
             governs the whole feed — not just the carousel. -->
        <section class="feed__section">
          <h2 class="feed__title">Theme your style</h2>
          <div class="chips colr__tabs" data-colr-tabs></div>
          <div data-colr-panels></div>
        </section>

        <section class="feed__section">
          <h2 class="feed__title">Hand-picked</h2>
          <div class="picks" data-picks></div>
        </section>

        <div class="feed__foot"></div>
      </div>
    </div>`);

  const stage      = $(node, '[data-stage]');
  const dots       = $(node, '[data-dots]');
  const colrTabs   = $(node, '[data-colr-tabs]');
  const colrPanels = $(node, '[data-colr-panels]');
  const picksBox   = $(node, '[data-picks]');

  let cards = [];
  let looks = [];
  let base  = 0;          // current fan position, in slots
  let idx   = 0;          // whole-slot index of the centred card
  let generation = 0;     // bumped per paint, so a stale timer can't fire

  /* ---- placement ------------------------------------------------------- */

  /** Signed distance from card i to position `at`, taking the short way
      round the ring — this is what makes the fan endless and always
      balanced on both sides of centre. */
  function offset(i, at) {
    const n = cards.length;
    let p = (i - at) % n;
    if (p > n / 2) p -= n;
    if (p < -n / 2) p += n;
    return p;
  }

  /** Lay every card out for a given (possibly fractional) fan position. */
  function place(at, animate) {
    cards.forEach((c, i) => {
      const p = offset(i, at);
      const a = Math.abs(p);
      c.style.transition = animate
        ? 'transform 560ms var(--ease-fan), opacity 320ms linear, filter 380ms linear'
        : 'none';
      c.style.transform =
        `translate(-50%, -50%) rotate(${(p * SLOT_ANGLE).toFixed(3)}deg) ` +
        `scale(${Math.max(0.62, 1 - a * SLOT_SCALE).toFixed(4)})`;
      c.style.zIndex  = String(100 - Math.round(a * 10));
      c.style.opacity = a > EDGE ? '0' : '1';
      /* Side cards recede into the dark so the centred one reads as the subject. */
      c.style.filter  = `brightness(${Math.max(0.42, 1 - a * SLOT_DIM).toFixed(3)})`;
      /* Every card you can actually see is clickable. Which action it fires
         depends on where it sits — see the click handler. Cards past the
         neighbours are off-limits so an invisible edge can't swallow a tap. */
      c.style.pointerEvents = a > 1.6 ? 'none' : 'auto';
      c.classList.toggle('is-front', a < 0.5);
    });
  }

  function settle(to, animate = true) {
    const n = cards.length;
    base = to;
    idx = ((Math.round(to) % n) + n) % n;
    place(base, animate);
    $$(dots, '.fan__dot').forEach((d, i) => d.classList.toggle('is-on', i === idx));
  }

  /* ---- render ---------------------------------------------------------- */

  /* Everything below the tabs belongs to the selected style, so the whole
     feed is repainted — not just the carousel. */
  function paintFeed() {
    const tab = store.activeTab;

    const colours = coloursFor(tab);
    colrTabs.innerHTML = colours.map((c, i) => `
      <button type="button" class="chip ${i === 0 ? 'is-picked' : ''}"
              data-colr="${esc(c.id)}" aria-pressed="${i === 0}">
        <i class="chip__dot" style="background:${c.swatch}"></i>${esc(c.name)}
      </button>`).join('');

    colrPanels.innerHTML = colours.map((c, i) => `
      <article class="colr ${i === 0 ? 'is-on' : ''}" data-colour="${esc(c.id)}">
        <div class="colr__hero">
          <img src="${c.img}" alt="${esc(c.name)} collection" loading="lazy">
          <span class="colr__label">${esc(c.name)}</span>
        </div>
        <div class="rail">
          ${c.items.map(it => `
            <button type="button" class="pitem" data-item="${esc(it.name)}">
              <span class="pitem__img"><img src="${shotUrl(it.shot)}" alt="${esc(it.name)}" loading="lazy"></span>
              <span class="pitem__name">${esc(it.name)}</span>
              <span class="pitem__price">${money(it.price)}</span>
            </button>`).join('')}
        </div>
      </article>`).join('');

    /* Garments, not looks — the small label is the slot it fills. */
    picksBox.innerHTML = picksFor(tab).map(p => `
      <button type="button" class="pick" data-pick="${esc(p.name)}">
        <span class="pick__img"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy"></span>
        <span class="pick__house">${esc(p.kind)}</span>
        <span class="pick__name">${esc(p.name)}</span>
        <span class="pick__price">${money(p.price)}</span>
      </button>`).join('');
  }

  function paint() {
    looks = looksFor(store.activeTab);
    paintFeed();

    stage.innerHTML = looks.map((l, i) => `
      <article class="fancard" data-i="${i}" data-look="${l.id}">
        <div class="fancard__img">
          <img src="${l.img}" alt="${esc(l.name)} on ${esc(store.firstName)}" loading="lazy">
        </div>
        <span class="fancard__i">(${pad(i + 1)})</span>
        <h3 class="fancard__name">${esc(l.name)}</h3>
        <div class="fancard__foot">
          <span class="fancard__by">${esc(l.why)}</span>
          <button type="button" class="fancard__open" data-open aria-label="Open ${esc(l.name)}">${icons.chevron}</button>
        </div>
      </article>`).join('');

    /* Real buttons, not spans — they are the keyboard route through the fan. */
    dots.innerHTML = looks.map((l, i) => `
      <button type="button" class="fan__dot ${i === 0 ? 'is-on' : ''}"
              data-dot="${i}" aria-label="Show ${esc(l.name)}"></button>`).join('');

    cards = $$(stage, '.fancard');

    /* Entrance: the fan opens from a closed stack. Start every card square on
       centre and invisible, then let the normal placement deal it out.

       Deliberately a timer, not requestAnimationFrame: rAF does not fire
       while the tab is hidden, which would strand the deck invisible AND
       untappable (no card would carry .is-front) until the tab was looked
       at again. A timeout always runs, so the deck is never left broken. */
    const opening = ++generation;
    cards.forEach((c, i) => {
      c.style.transition = 'none';
      c.style.transform = 'translate(-50%, -50%) rotate(0deg) scale(.92)';
      c.style.opacity = '0';
      c.style.transitionDelay = `${i * 45}ms`;
    });
    setTimeout(() => {
      if (opening !== generation) return;      // a newer tab won the race
      settle(0, true);
      setTimeout(() => {
        if (opening !== generation) return;
        cards.forEach(c => { c.style.transitionDelay = ''; });
      }, 640);
    }, 30);
  }

  /* ---- drag ------------------------------------------------------------ */

  let dragging = false, pending = false;
  let startX = 0, startY = 0, dx = 0, moved = false, pid = null;
  let grabbedAt = 0;   // fan position when the finger went down

  stage.addEventListener('pointerdown', ev => {
    pending = true; dragging = false; moved = false;
    startX = ev.clientX; startY = ev.clientY; dx = 0;
    /* Grab from wherever the fan currently is, so catching a card
       mid-settle picks it up instead of snapping. */
    grabbedAt = base;
    pid = ev.pointerId;
    /* Deliberately NOT capturing yet. The feed scrolls vertically now, and
       capturing on pointerdown would swallow an upward flick that started
       over the fan — the page would refuse to scroll anywhere near it. */
  });

  stage.addEventListener('pointermove', ev => {
    if (ev.pointerId !== pid) return;
    dx = ev.clientX - startX;
    const dy = ev.clientY - startY;

    /* Decide the axis once, on the first movement past the tap threshold:
       mostly sideways is the fan's, mostly vertical belongs to the feed. */
    if (pending) {
      if (Math.hypot(dx, dy) <= TAP_SLOP) return;    // still might be a tap
      pending = false;
      if (Math.abs(dy) > Math.abs(dx)) return;       // let the page scroll
      dragging = true; moved = true;
      try { stage.setPointerCapture(pid); } catch { /* capture is best-effort */ }
    }
    if (!dragging) return;
    /* The ring has no ends, so the drag never needs to rubber-band. */
    base = grabbedAt - dx / DRAG_UNIT;
    place(base, false);
  });

  function endDrag(ev) {
    if (ev.pointerId !== pid) return;
    pending = false;
    if (!dragging) return;
    dragging = false;

    /* Past a fifth of a slot the fan commits to the next card; short of it,
       it falls back to where it came from. */
    const drift = base - grabbedAt;
    let target = grabbedAt;
    if (drift > COMMIT) target = grabbedAt + Math.max(1, Math.round(drift));
    else if (drift < -COMMIT) target = grabbedAt + Math.min(-1, Math.round(drift));
    settle(Math.round(target));
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  /* ---- taps ------------------------------------------------------------ */

  function openFront(card) {
    const l = looks[idx];
    if (!l) return;
    /* Approval belongs to the look that was sent — a new look starts fresh. */
    if (!store.activeLook || store.activeLook.id !== l.id) {
      store.approved = false;
      store.comment = '';
    }
    store.activeLook = l;
    if (!has('detail')) {
      toast(`"${l.name}" — Style + Buy is the next screen`);
      return;
    }
    /* The card's photograph flies into the detail hero, so the screen looks
       like it grew out of the card you tapped. 'instant' because the flight
       is the transition — the screen must not slide in underneath it. */
    expandInto(
      card,
      async () => {
        const entry = await go('detail', {}, { transition: 'instant' });
        if (!entry) return null;
        entry.node.classList.add('morph-in');
        setTimeout(() => entry.node.classList.remove('morph-in'), 900);
        return entry.node;
      },
      '.detail__hero',
    );
  }

  /* One rule for every card: if it's already the one you're looking at, go
     to it; if it isn't, bring it round first. Jumping straight into Style +
     Buy from a card you can only half-see would be a surprise. */
  stage.addEventListener('click', ev => {
    if (moved) { moved = false; return; }   // that click was the end of a swipe
    const card = ev.target.closest('.fancard');
    if (!card) return;
    const p = offset(+card.dataset.i, base);
    if (Math.abs(p) < 0.5) openFront(card);
    else settle(base + p);
  });

  dots.addEventListener('click', ev => {
    const d = ev.target.closest('[data-dot]');
    /* Travel the short way round rather than unwinding the whole ring. */
    if (d) settle(base + offset(+d.dataset.dot, base));
  });

  /* ---- tabs + chrome --------------------------------------------------- */

  /* ---- Active tab outline ----------------------------------------------
     Drawn as a single continuous path: it runs in along the divider, sweeps
     up around the selected tab and back down to the divider on the far side.

     One path rather than an element with pseudo-element corners, because
     separate elements meet at seams — their borders anti-alias independently
     and the joins show as nicks at exactly the corners that are supposed to
     be the smoothest part of the shape.

     TOP_R rounds the tab's upper corners; SWEEP is the horizontal reach of
     the concave S-curve at each foot. SWEEP wants to be generous — that long,
     shallow flare is what separates this from a rectangle with rounded
     corners. */
  const svg  = $(node, '[data-shape]');
  const path = $(node, '[data-navpath]');
  const TOP_R = 14;
  const SWEEP = 18;

  function navPath(x, w, W, H) {
    const l = x, r = x + w;
    const base = H - 0.5;           // half-pixel so a 1px stroke stays crisp
    const n = v => v.toFixed(2);

    /* When the selected tab is hard against an edge there is no room for a
       run of divider beside it. Emitting one anyway left a short orphaned
       line poking out past the curve at the first and last tabs. */
    /* Each foot needs SWEEP px of horizontal run-out to come back down onto
       the baseline. The first and last tab have less room than that, so the
       foot reaches only as far as the edge allows: the curve still LANDS on
       the baseline, just more steeply, instead of being sliced off mid-fall
       by the screen edge. The vertical rise stays SWEEP so the tab's sides
       are the same height whichever tab is selected. */
    const swL = Math.max(0, Math.min(SWEEP, l));
    const swR = Math.max(0, Math.min(SWEEP, W - r));
    const startX = l - swL, endX = r + swR;

    const d = [];
    // Leading divider, but only if the curve does not already start at the edge.
    d.push(startX > 0.01 ? `M0 ${base} H${n(startX)}` : `M${n(startX)} ${base}`);
    /* concave: divider bends up into the tab's left side */
    d.push(`C${n(l - swL / 2)} ${base} ${n(l)} ${n(base - SWEEP / 2)} ${n(l)} ${n(base - SWEEP)}`);
    d.push(`V${TOP_R + 0.5}`);
    d.push(`Q${n(l)} 0.5 ${n(l + TOP_R)} 0.5`);
    d.push(`H${n(r - TOP_R)}`);
    d.push(`Q${n(r)} 0.5 ${n(r)} ${TOP_R + 0.5}`);
    d.push(`V${n(base - SWEEP)}`);
    /* concave: right side bends back out into the divider */
    d.push(`C${n(r)} ${n(base - SWEEP / 2)} ${n(r + swR / 2)} ${base} ${n(endX)} ${base}`);
    if (endX < W - 0.01) d.push(`H${W}`);
    return d.join(' ');
  }

  /* Geometry the animation interpolates between. */
  let curX = 0, curW = 0, raf = 0, settleTimer = 0;

  function drawNav(x, w) {
    const track = svg.parentElement;
    const W = track.scrollWidth;
    const H = svg.clientHeight || 40;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    path.setAttribute('d', navPath(x, w, W, H));
  }

  /* Cheaper than it looks: one short path re-emitted per frame for ~460ms,
     and it is the only way to interpolate the SHAPE rather than slide a
     fixed silhouette around. */
  const easeTab = t => 1 - Math.pow(1 - t, 3);

  function syncShape(animate = true) {
    const on = $(node, '.tab.is-on');
    if (!on) return;
    const toX = on.offsetLeft, toW = on.offsetWidth;

    cancelAnimationFrame(raf);
    clearTimeout(settleTimer);
    if (!animate || (curW === 0)) {
      curX = toX; curW = toW; drawNav(curX, curW);
      return;
    }

    const fromX = curX, fromW = curW, t0 = performance.now(), DUR = 460;
    const step = now => {
      const p = Math.min(1, (now - t0) / DUR);
      const e = easeTab(p);
      curX = fromX + (toX - fromX) * e;
      curW = fromW + (toW - fromW) * e;
      drawNav(curX, curW);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    /* rAF does not run while the tab is backgrounded, which would strand the
       outline part-way between two tabs. A timer always fires, so the shape
       is guaranteed to land on the selected tab even if no frame ever ran. */
    settleTimer = setTimeout(() => {
      cancelAnimationFrame(raf);
      curX = toX; curW = toW; drawNav(curX, curW);
    }, DUR + 80);
  }

  $(node, '[data-tabs]').addEventListener('click', ev => {
    const t = ev.target.closest('.tab');
    if (!t || t.classList.contains('is-on')) return;
    $$(node, '.tab').forEach(x => x.classList.toggle('is-on', x === t));
    store.activeTab = t.dataset.tab;
    syncShape();
    t.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    idx = 0; base = 0;
    paint();
  });

  /* First placement must not animate — the shape should already be in place
     when the screen appears, not slide in from the left edge. Deferred a
     frame so the tabs have been laid out and can be measured. */
  requestAnimationFrame(() => syncShape(false));
  /* Webfonts land after first paint and change label widths under us. */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => syncShape(false));
  }
  window.addEventListener('resize', () => syncShape(false));

  $(node, '[data-act=alerts]').addEventListener('click', () => toast('No new notifications'));

  /* Colour tabs swap which collection is on show. The panels all stay in the
     DOM and are toggled, so switching back is instant and the photographs
     never reload. */
  $(node, '[data-colr-tabs]').addEventListener('click', ev => {
    const b = ev.target.closest('[data-colr]');
    if (!b) return;
    $$(node, '[data-colr]').forEach(c => {
      const on = c === b;
      c.classList.toggle('is-picked', on);
      c.setAttribute('aria-pressed', String(on));
    });
    $$(node, '.colr').forEach(p => p.classList.toggle('is-on', p.dataset.colour === b.dataset.colr));
  });

  /* The new sections are browse-only in this build — one delegated listener
     rather than a handler per tile. */
  node.addEventListener('click', ev => {
    const item = ev.target.closest('[data-item]');
    if (item) return toast(`${item.dataset.item} — added to the shelf soon`);
    const pick = ev.target.closest('[data-pick]');
    if (pick) toast(`${pick.dataset.pick} — hand-picked look`);
  });

  paint();
  /* The same pending reaction, delivered here instead, when the moment
     arrives while the user is on the feed. It carries the look it is about,
     so tapping it opens THAT style rather than whatever is on top of the
     deck now. */
  presentOn('landing', node, pending => {
    reactionToast(node, {
      avatar: SHOWCASE.recipient,
      text:   REACTION_TEXT,
      emoji:  REACTION_EMOJI,
      onOpen: () => {
        store.activeLook = pending.look;
        if (pending.tab) store.activeTab = pending.tab;
        if (has('detail')) go('detail', {}, { transition: 'fade' });
      },
    });
  });

  return node;
}
