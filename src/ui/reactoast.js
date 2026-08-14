/* The avatar's reaction, delivered on the landing feed.

   Not router.toast(): that one is a passive, 1.8s status line. This is a
   message FROM someone — long-lived, tappable (it opens the style it is about)
   and swipe-dismissable. It borrows the toast's surface, radius and shadow so
   it still reads as the same family of message, and the recipient's own avatar
   sits at its head so the source is unmistakable. */

import { el, esc } from './dom.js';

const LIFETIME  = 15000;   // how long it stays up once shown — not the delay before it appears
const THRESHOLD = 64;      // px of travel past which a release dismisses
const RESIST    = 0.55;    // the toast trails the finger rather than tracking it
const TAP_SLOP  = 6;       // movement under this is still a tap, not a drag

/**
 * @param {Element}  host    the screen node to live inside (dies with it)
 * @param {string}   avatar  image URL for the person reacting
 * @param {string}   text    the message
 * @param {string}   emoji   the reaction
 * @param {Function} onOpen  tapping the toast
 */
export function reactionToast(host, { avatar, text, emoji, onOpen }) {
  const node = el(`
    <div class="reax" role="button" tabindex="0" aria-live="polite"
         aria-label="${esc(text)} — open this style">
      <span class="reax__avi"><img src="${avatar}" alt=""></span>
      <span class="reax__msg">
        <span class="reax__text">${esc(text)}</span>
        <span class="reax__emoji" aria-hidden="true">${emoji}</span>
      </span>
    </div>`);
  host.appendChild(node);

  let life = 0;
  let gone = false;
  const armLife = () => { clearTimeout(life); life = setTimeout(() => out(0, -14), LIFETIME); };
  armLife();

  /** Leave in the direction it was thrown, then remove. */
  function out(tx, ty) {
    if (gone) return;
    gone = true;
    clearTimeout(life);
    node.style.pointerEvents = 'none';
    node.classList.add('is-out');
    node.style.transform = `translate(${tx}px, ${ty}px) scale(.98)`;
    node.style.opacity = '0';
    setTimeout(() => node.remove(), 260);
  }

  /* ---- swipe: left, right or up dismisses; down only stretches ---------- */
  let pid = null, x0 = 0, y0 = 0, dx = 0, dy = 0, dragging = false, moved = false;

  node.addEventListener('pointerdown', ev => {
    if (gone) return;
    pid = ev.pointerId; x0 = ev.clientX; y0 = ev.clientY;
    dx = dy = 0; moved = false; dragging = true;
    clearTimeout(life);                       // held: do not expire under the finger
    node.classList.add('is-held');
    try { node.setPointerCapture(pid); } catch { /* capture is a nicety */ }
  });

  node.addEventListener('pointermove', ev => {
    if (!dragging || ev.pointerId !== pid) return;
    dx = ev.clientX - x0; dy = ev.clientY - y0;
    if (!moved && Math.hypot(dx, dy) > TAP_SLOP) moved = true;
    if (!moved) return;
    /* Downward is not a dismissal, so it is damped much harder — the toast
       gives a little and clearly refuses to go that way. */
    const ty = dy < 0 ? dy * RESIST : dy * 0.14;
    const travel = Math.max(Math.abs(dx), Math.max(0, -dy)) * RESIST;
    node.style.transform = `translate(${dx * RESIST}px, ${ty}px)`;
    node.style.opacity = String(Math.max(0.25, 1 - travel / 240));
  });

  const release = ev => {
    if (!dragging || ev.pointerId !== pid) return;
    dragging = false;
    node.classList.remove('is-held');
    try { node.releasePointerCapture(pid); } catch { /* already gone */ }

    /* Re-arm before deciding: pointerdown cleared the expiry so it could not
       fire under a held finger, and a release that is NOT a swipe has to put
       it back. Only a real tap is exempt, and the click handler dismisses
       that anyway — but a pointercancel lands here too, with no click behind
       it, and `touch-action: pan-y` makes that reachable every time a
       vertical drag is handed off to the scroller. Without this the toast
       stayed on screen indefinitely. */
    armLife();
    if (!moved) return;                       // a tap: the click handler has it

    const sx = dx * RESIST, up = -dy * RESIST;
    if (Math.abs(sx) > THRESHOLD) return out(Math.sign(sx) * 420, 0);
    if (up > THRESHOLD)           return out(0, -200);

    node.style.transform = '';                // under the threshold: settle back
    node.style.opacity = '';
  };
  node.addEventListener('pointerup', release);
  node.addEventListener('pointercancel', release);

  /* ---- tap ------------------------------------------------------------- */
  node.addEventListener('click', () => {
    if (gone || moved) return;                // a completed swipe is not a tap
    out(0, -14);
    onOpen();
  });
  node.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    if (gone) return;
    out(0, -14);
    onOpen();
  });

  return node;
}
