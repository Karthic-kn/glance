/* Shared-element transition.

   Lifts the photograph out of the element you tapped, flies it to where the
   same photograph lives on the next screen, and hands over. The tap and the
   arrival read as one movement instead of two.

   The flight is a pure transform (translate + uniform scale) on a single
   layer, so it stays on the compositor. It is laid out at the DESTINATION
   rect and given a starting transform that maps it back onto the source —
   animating to identity is then exact at the landing end, which is the end
   that has to be seamless. */

import { overlayLayer } from '../router.js';

const DUR  = 460;
const EASE = 'cubic-bezier(.22, 1, .36, 1)';

/* Corner radius in px, for a box of a known size. A percentage radius — a
   circle is border-radius: 50% — comes back from getComputedStyle as "50%",
   and parseFloat would read that as 50px. A circular destination would then
   be animated to a rounded rectangle and only snap round at teardown. */
function radiusPx(el, box) {
  const v = getComputedStyle(el).borderTopLeftRadius || '0';
  return v.endsWith('%') ? (parseFloat(v) / 100) * box.width : (parseFloat(v) || 0);
}

/**
 * @param {Element}  source     the tapped element (must contain an <img>)
 * @param {Function} navigate   async; returns the destination screen's node
 * @param {string}   targetSel  the matching element inside that node
 */
export async function expandInto(source, navigate, targetSel) {
  const img = source && source.querySelector('img');
  const from = source && source.getBoundingClientRect();

  /* No source to fly, or it's collapsed — just navigate. The transition is a
     courtesy; it must never be the reason a tap fails to go anywhere. */
  if (!img || !from || !from.width) return navigate();

  const layer = overlayLayer();
  const host  = layer.getBoundingClientRect();
  const fromRadius = radiusPx(source, from);

  /* Scope the lookup to the screen we just pushed. A document-wide query
     would find whichever matching element comes first in the DOM — which on
     a re-entry is the outgoing screen's, and a hidden element measures zero,
     silently costing the transition. */
  const arrived = await navigate();
  const target = arrived && arrived.querySelector(targetSel);
  if (!target) return;                       // destination changed shape; skip
  const to = target.getBoundingClientRect();
  if (!to.width) return;

  const scale = from.width / to.width;
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const toRadius = radiusPx(target, to);

  const fly = document.createElement('div');
  fly.className = 'morph';
  Object.assign(fly.style, {
    left:   `${to.left - host.left}px`,
    top:    `${to.top - host.top}px`,
    width:  `${to.width}px`,
    height: `${to.height}px`,
  });
  const flyImg = document.createElement('img');
  flyImg.src = img.currentSrc || img.src;
  fly.appendChild(flyImg);

  /* The source's own face — its scrims, title and caption — rides along and
     dissolves early. Without it the flight starts as a bare photograph and
     everything the card was wearing vanishes on the first frame. */
  const face = source.cloneNode(true);
  face.classList.add('morph__face');
  face.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;margin:0;' +
    'transform:none;box-shadow:none;outline:none;border-radius:inherit;';
  fly.appendChild(face);

  /* The destination's scrim grows in as the source's dissolves, so the dark
     wash under the caption is continuous instead of snapping on at handover. */
  const scrim = document.createElement('span');
  scrim.className = 'morph__scrim';
  fly.appendChild(scrim);

  layer.appendChild(fly);

  /* Hide the real one so there aren't two of the same photograph mid-flight. */
  target.style.visibility = 'hidden';

  const anim = fly.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
      /* Radius is scaled by the transform, so pre-divide to make it *land*
         on screen at the source's actual corner radius. */
      borderRadius: `${fromRadius / scale}px` },
    { transform: 'translate(0px, 0px) scale(1)', borderRadius: `${toRadius}px` },
  ], { duration: DUR, easing: EASE, fill: 'both' });

  /* Cross-fade, timed inside the flight rather than after it.

     The incoming wash rides the SAME duration and curve as the growth, so it
     deepens exactly in step with the image. Given its own slower timing it
     lagged the motion — the photograph finished growing while the wash was
     still only half on, which read as the dark band sliding in late. */
  face.animate([{ opacity: 1 }, { opacity: 0 }],
    { duration: DUR * 0.45, easing: 'linear', fill: 'both' });
  scrim.animate([{ opacity: 0 }, { opacity: 1 }],
    { duration: DUR, easing: EASE, fill: 'both' });

  /* Teardown has to be idempotent and guaranteed. If it is skipped, a copy of
     the photograph is left pinned over the app with the real hero hidden
     underneath it — the screen looks fine but nothing on it can be tapped.
     Awaiting anim.finished alone is not enough: the promise does not settle
     if the flight is interrupted (navigated away mid-flight, tab
     backgrounded, animation cancelled), so listen for the events AND keep a
     wall-clock backstop, exactly as the router's settled() does. */
  let torndown = false;
  const cleanup = () => {
    if (torndown) return;
    torndown = true;
    clearTimeout(safety);
    target.style.visibility = '';
    fly.remove();
  };
  const safety = setTimeout(cleanup, DUR + 240);
  anim.addEventListener('finish', cleanup);
  anim.addEventListener('cancel', cleanup);
}

/**
 * Carry one photograph across a screen change, while everything around it
 * swaps. Unlike expandInto there is no face or scrim to trade — the image is
 * the only thing common to both screens, which is exactly the point: it is
 * the fixed reference the rest of the interface changes around.
 *
 * @param {Element}  source     the element holding the photograph now
 * @param {Function} navigate   async; returns the destination screen's node
 * @param {string}   targetSel  where the same photograph lands
 * @param {number}   duration   match the screen's own transition so the
 *                              landing and the arrival finish together
 */
export async function moveInto(source, navigate, targetSel, duration = DUR) {
  const img = source && source.querySelector('img');
  const from = source && source.getBoundingClientRect();
  if (!img || !from || !from.width) return navigate();

  const layer = overlayLayer();
  const host  = layer.getBoundingClientRect();
  const fromRadius = radiusPx(source, from);
  const src = img.currentSrc || img.src;

  /* Hide it before the outgoing screen dissolves, or the photograph would
     both fade out with its screen AND fly — two copies of the same thing. */
  source.style.visibility = 'hidden';

  const arrived = await navigate();
  const target = arrived && arrived.querySelector(targetSel);
  if (!target) { source.style.visibility = ''; return; }
  const to = target.getBoundingClientRect();
  if (!to.width) { source.style.visibility = ''; return; }

  const scale = from.width / to.width;
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const tcs = getComputedStyle(target);
  const toRadius = radiusPx(target, to);

  const fly = document.createElement('div');
  fly.className = 'morph';
  Object.assign(fly.style, {
    left:   `${to.left - host.left}px`,
    top:    `${to.top - host.top}px`,
    width:  `${to.width}px`,
    height: `${to.height}px`,
    /* Carry the destination's glow so the photograph arrives already lit,
       rather than the light switching on once it lands. */
    boxShadow: tcs.boxShadow,
  });
  const flyImg = document.createElement('img');
  flyImg.src = src;
  fly.appendChild(flyImg);
  layer.appendChild(fly);

  target.style.visibility = 'hidden';

  const anim = fly.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
      borderRadius: `${fromRadius / scale}px` },
    { transform: 'translate(0px, 0px) scale(1)', borderRadius: `${toRadius}px` },
  ], { duration, easing: EASE, fill: 'both' });

  let torndown = false;
  const cleanup = () => {
    if (torndown) return;
    torndown = true;
    clearTimeout(safety);
    target.style.visibility = '';
    source.style.visibility = '';
    fly.remove();
  };
  const safety = setTimeout(cleanup, duration + 240);
  anim.addEventListener('finish', cleanup);
  anim.addEventListener('cancel', cleanup);
}

/**
 * The way back: the big photograph shrinks into the small one it came from.
 * Mirrors expandInto — the flight is still laid out at the destination and
 * transformed back onto the source, so it lands exactly on the card.
 *
 * @param {Element}  source     the large element being left
 * @param {Function} navigate   async; returns the revealed screen's node
 * @param {string}   targetSel  the small element to land on, inside that node
 */
export async function collapseInto(source, navigate, targetSel) {
  const img = source && source.querySelector('img');
  const from = source && source.getBoundingClientRect();
  if (!img || !from || !from.width) return navigate();

  const layer = overlayLayer();
  const host  = layer.getBoundingClientRect();
  const fromRadius = radiusPx(source, from);
  const src = img.currentSrc || img.src;

  const revealed = await navigate();
  const target = revealed && revealed.querySelector(targetSel);
  if (!target) return;
  const to = target.getBoundingClientRect();
  if (!to.width) return;

  const scale = from.width / to.width;          // > 1 collapsing inward
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const toRadius = radiusPx(target, to);

  const fly = document.createElement('div');
  fly.className = 'morph';
  Object.assign(fly.style, {
    left:   `${to.left - host.left}px`,
    top:    `${to.top - host.top}px`,
    width:  `${to.width}px`,
    height: `${to.height}px`,
  });
  const flyImg = document.createElement('img');
  flyImg.src = src;
  fly.appendChild(flyImg);

  /* Going out: the big screen's wash. Going in: the card's own face. The two
     trade places, the reverse of the expansion. */
  const scrim = document.createElement('span');
  scrim.className = 'morph__scrim';
  fly.appendChild(scrim);

  const face = target.cloneNode(true);
  face.classList.add('morph__face');
  face.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;margin:0;' +
    'transform:none;box-shadow:none;outline:none;border-radius:inherit;opacity:0;';
  fly.appendChild(face);

  layer.appendChild(fly);
  target.style.visibility = 'hidden';

  const anim = fly.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
      borderRadius: `${fromRadius / scale}px` },
    { transform: 'translate(0px, 0px) scale(1)', borderRadius: `${toRadius}px` },
  ], { duration: DUR, easing: EASE, fill: 'both' });

  scrim.animate([{ opacity: 1 }, { opacity: 0 }],
    { duration: DUR, easing: EASE, fill: 'both' });
  face.animate([{ opacity: 0 }, { opacity: 1 }],
    { duration: DUR * 0.6, delay: DUR * 0.35, easing: 'linear', fill: 'both' });

  let torndown = false;
  const cleanup = () => {
    if (torndown) return;
    torndown = true;
    clearTimeout(safety);
    target.style.visibility = '';
    fly.remove();
  };
  const safety = setTimeout(cleanup, DUR + 240);
  anim.addEventListener('finish', cleanup);
  anim.addEventListener('cancel', cleanup);
}
