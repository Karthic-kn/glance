/* Send → delayed avatar reaction.

   The pending reaction lives here rather than inside a screen, because the
   screens do not survive navigation: the router calls a factory to build a
   fresh node on every push and removes the old one. A timer started inside
   detail() would therefore restart on every arrival and be orphaned on every
   departure — exactly the two failure modes this flow must not have.

   What persists instead is a TIMESTAMP on the store. Nothing here is keyed off
   "a component mounted"; the question is always "is Date.now() past dueAt".
   Screens offer themselves as presenters, and whichever one is on top when the
   moment arrives gets to show it — once, for one send. */

import { store } from './state.js';
import { currentScreen } from './router.js';

const REACTION_DELAY = 10000;
export const REACTION_TEXT  = 'This style looks cool';
export const REACTION_EMOJI = '\u{1F44D}';

/* How often to look again when the moment arrives but nothing can show it yet
   — mid-transition, or a screen that offers no presenter. Cheap, and it stops
   as soon as the reaction is consumed. */
const RETRY = 300;

const MAX_RETRIES = 40;        // ~12s of looking before giving up

let timer = 0;
let retries = 0;
const presenters = [];          // { screen, node, show }

/**
 * The user tapped Send. A second send for anything REPLACES the pending
 * reaction rather than stacking another timer beside it.
 */
export function sendStyle(look, tab) {
  const now = Date.now();
  retries = 0;
  store.sent = { look, tab, sentAt: now, dueAt: now + REACTION_DELAY };
  arm();
}

function arm() {
  clearTimeout(timer);
  if (!store.sent) return;
  timer = setTimeout(deliver, Math.max(0, store.sent.dueAt - Date.now()));
}

/**
 * A screen offering to present the reaction. `node` is that screen's root: it
 * is how a live screen is told apart from one the router has already thrown
 * away, since a rebuilt screen has the same name but a different node.
 */
export function presentOn(screen, node, show) {
  prune();                       // the router discards screen nodes; we must too
  presenters.push({ screen, node, show });
  /* go() pushes onto the stack AFTER the factory returns, so right now
     currentScreen() is still the screen being LEFT. Defer until this one is
     genuinely on top, or deliver() would look at the wrong screen. */
  setTimeout(checkPending, 0);
}

/** Resolve from the stored timestamp — never from "this screen just mounted". */
function checkPending() {
  if (!store.sent) return;
  retries = 0;
  if (Date.now() >= store.sent.dueAt) deliver();
  else arm();
}

function prune() {
  for (let i = presenters.length - 1; i >= 0; i--) {
    if (!presenters[i].node.isConnected) presenters.splice(i, 1);
  }
}

function deliver() {
  const pending = store.sent;
  if (!pending) return;

  prune();
  const top = currentScreen();
  const p = top && presenters.find(x => x.screen === top.name && x.node === top.node);
  if (!p) {
    /* Overdue but undeliverable. Keep it pending and look again shortly: the
       user may be mid-transition, or on a screen that does not present. This
       is what makes "left the page and came back" work without the screens
       having to know anything about the timer. */
    clearTimeout(timer);
    /* Bounded: if the user simply never returns to a screen that presents,
       stop rather than polling for the rest of the session. presentOn() calls
       checkPending() on the next mount, so nothing is actually lost. */
    if (++retries <= MAX_RETRIES) timer = setTimeout(deliver, RETRY);
    return;
  }

  clearTimeout(timer);
  store.sent = null;      // consumed BEFORE showing, so one send = one reaction
  p.show(pending);
}
