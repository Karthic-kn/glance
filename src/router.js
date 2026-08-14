/* Screen-stack router. Behaves like a native app: push / pop with
   directional transitions, not URL navigation. */

import { el } from './ui/dom.js';

let stackEl = null;
let overlayEl = null;
const registry = new Map();
const stack = [];          // [{ name, props, node, tab }]
let busy = false;

export function initRouter({ stack: s, overlay }) { stackEl = s; overlayEl = overlay; }
/** The layer above the screen stack — toasts, sheets, shared-element flights. */
export const overlayLayer = () => overlayEl;
export function register(name, factory) { registry.set(name, factory); }
export const has = name => registry.has(name);
export const currentScreen = () => stack[stack.length - 1] || null;

function build(name, props) {
  const factory = registry.get(name);
  if (!factory) throw new Error(`Unknown screen: ${name}`);
  const node = factory(props || {});
  node.classList.add('screen');
  return node;
}

/* Named transitions. `out: null` means the screen being left holds still —
   used by the reveal transitions, where the new screen is uncovered on top of
   a stationary one rather than swapped with it. */
const TRANSITIONS = {
  push:  { in: 'anim-push-in',  out: 'anim-push-out' },
  fade:  { in: 'anim-fade-in',  out: 'anim-fade-out' },
  cross: { in: 'anim-cross-in', out: 'anim-cross-out' },
  /* The only reveal with an `out`: the outgoing screen's content has to
     actually leave, because that emptying IS the first half of the effect. */
  dissolve: { in: 'anim-dissolve-in', out: 'anim-dissolve-out' },
  split:    { in: 'anim-split-in',    out: null },
};

/* Transitions that look the same run backwards as forwards — the two screens
   simply swap roles. Directional ones (push) reverse into pop instead. */
const SYMMETRIC = new Set(['dissolve', 'cross', 'fade']);

/**
 * Push a new screen.
 * `settle: false` resolves as soon as the incoming screen is on-screen and
 * animating, instead of waiting for the transition to end. A shared-element
 * flight needs that: it can only measure its destination once the screen
 * exists, and if it has to wait for the transition to finish it starts after
 * everything else has already changed — which is the opposite of the point.
 * `busy` still holds until the transition really ends, so returning early
 * cannot let a second navigation interleave.
 */
export async function go(name, props = {}, { transition = 'push', settle = true } = {}) {
  if (busy) return null;
  busy = true;

  try {
    const prev = currentScreen();
    const node = build(name, props);
    stackEl.appendChild(node);
    const entry = { name, props, node, transition };
    stack.push(entry);

    if (transition === 'none' || !prev) {
      if (prev) prev.node.remove();
      busy = false;
      return entry;
    }

    /* 'instant' shows the new screen with no animation of its own, because
       something else is animating on top of it — a shared-element flight.
       Unlike 'none' it keeps the previous screen in the stack (merely
       hidden), so back() still has a screen to return to. */
    if (transition === 'instant') {
      prev.node.style.display = 'none';
      busy = false;
      return entry;
    }

    const { in: inAnim, out: outAnim } = TRANSITIONS[transition] || TRANSITIONS.push;
    node.classList.add(inAnim);
    /* Reveal transitions have no outgoing animation on purpose: the screen
       being left simply holds still underneath while the new one is uncovered
       over it. Moving or fading it would defeat the effect. */
    if (outAnim) prev.node.classList.add(outAnim);

    const finish = settled(node).then(() => {
      node.classList.remove(inAnim);
      if (outAnim) prev.node.classList.remove(outAnim);
      prev.node.style.display = 'none';
    }).finally(() => { busy = false; });

    if (settle) await finish;
    return entry;
  } catch (err) {
    busy = false;
    throw err;
  }
}

/* Waits for the screen's own transition animation — child animations
   (AI glow, pulsing rings) bubble `animationend` and must be ignored. */
function settled(node) {
  return new Promise(resolve => {
    const done = ev => {
      if (ev.target !== node) return;
      node.removeEventListener('animationend', done);
      clearTimeout(safety);
      resolve();
    };
    node.addEventListener('animationend', done);
    /* Backstop, measured from the animation that is actually running rather
       than a fixed number. Too short and the outgoing screen is hidden
       mid-animation — a reveal would then uncover the app background instead
       of the screen it is lifting away from. Too long and `busy` blocks the
       next navigation for the remainder, which silently swallows taps. A
       constant cannot satisfy both once transitions differ in length. */
    const cs = getComputedStyle(node);
    const secs = p => (parseFloat(cs[p]) || 0) * 1000;   // computed values are in seconds
    const safety = setTimeout(() => {
      node.removeEventListener('animationend', done);
      resolve();
    }, Math.max(400, secs('animationDuration') + secs('animationDelay') + 200));
  });
}

/** Replace the top screen (no back entry). */
export async function replace(name, props = {}, opts = {}) {
  const prev = stack.pop();
  const entry = await go(name, props, opts);
  if (!entry && prev) { stack.push(prev); return null; }   // navigation was busy
  if (prev) prev.node.remove();
  return entry;
}

/** Reset the stack down to a single screen — used for tab switches. */
export async function root(name, props = {}, opts = { transition: 'fade' }) {
  const old = stack.splice(0, stack.length);
  const entry = await go(name, props, old.length ? opts : { transition: 'none' });
  if (!entry) { stack.push(...old); return null; }          // navigation was busy
  old.forEach(e => e.node.remove());
  return entry;
}

export async function back({ transition = 'pop' } = {}) {
  if (busy || stack.length < 2) return null;
  busy = true;

  try {
    const top = stack.pop();
    const under = currentScreen();
    under.node.style.display = '';

    /* 'instant' hands the animation to the caller — a shared element flying
       back is doing the work, and a pop underneath it would fight it. */
    if (transition === 'instant') {
      top.node.remove();
      return under.node;
    }

    /* Leaving a screen should look like arriving at it, reversed. For the
       symmetric transitions that means replaying the very same pair with the
       two screens swapping roles: whatever dissolved in now dissolves out.
       Only the directional ones need a separate reverse (push → pop). */
    const t = SYMMETRIC.has(top.transition) && TRANSITIONS[top.transition];
    if (t) {
      under.node.classList.add(t.in);
      if (t.out) top.node.classList.add(t.out);
      await settled(under.node);          // the arriving screen owns the timing
      under.node.classList.remove(t.in);
      top.node.remove();
      return under.node;
    }

    top.node.classList.add('anim-pop-out');
    under.node.classList.add('anim-pop-in');
    await settled(top.node);
    top.node.remove();
    under.node.classList.remove('anim-pop-in');
    return under.node;
  } finally {
    busy = false;
  }
}

/** Drop every screen above the named one (used after a flow completes). */
export function unwindTo(name) {
  while (stack.length > 1 && stack[stack.length - 1].name !== name) {
    stack.pop().node.remove();
  }
  const top = currentScreen();
  if (top) top.node.style.display = '';
}

/* ---- Toast ---- */
let toastNode = null;
/** `top: true` puts it where the avatar's reactions appear, fully rounded. */
export function toast(msg, ms = 1800, { top = false } = {}) {
  if (toastNode) toastNode.remove();
  toastNode = el(`<div class="toast ${top ? 'toast--top' : ''}"><span>${msg}</span></div>`);
  overlayEl.appendChild(toastNode);
  const n = toastNode;
  setTimeout(() => {
    n.classList.add('is-out');
    setTimeout(() => n.remove(), 300);
  }, ms);
}
