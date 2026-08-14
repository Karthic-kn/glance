/* Screen 6 · Style + Buy — and 6b, the same screen after approval.
   Buying is always available; Send is optional and never a gate. */

import { el, $, $$, esc, wait } from '../ui/dom.js';
import { gbtn, btn, badgeFor } from '../ui/components.js';
import { icons } from '../ui/icons.js';
import { openSheet } from '../ui/sheet.js';
import { collapseInto } from '../ui/morph.js';
import { SWAPS, SHOWCASE, productPhoto, looksFor } from '../data.js';
import { store } from '../state.js';
import { back, toast } from '../router.js';
import { sendStyle, presentOn, REACTION_TEXT, REACTION_EMOJI } from '../reaction.js';

export default function detail() {
  const look = store.activeLook || looksFor(store.activeTab || 'Boho')[0];
  const name = store.firstName;
  const approved = store.approved;

  const total = () => look.products.reduce((sum, p) => sum + p.price, 0);
  const money = n => `\u20b9${n.toLocaleString('en-IN')}`;

  const node = el(`
    <div class="screen detail">
      <div class="screen__scroll">
        <div class="detail__hero">
          <img class="detail__render" src="${look.img}" alt="${esc(look.name)} on ${esc(name)}">

          <div class="detail__top">
            ${gbtn('back', { act: 'back' })}
            ${gbtn('more', { act: 'more' })}
          </div>

          <div class="detail__rail">
            ${gbtn('heart', { act: 'save', label: 'Save' })}
            ${gbtn('download', { act: 'download', label: 'Download' })}
            ${approved
              ? gbtn('thumbUp', { act: 'approved', cls: 'gbtn--ok', label: 'Approved' })
              : gbtn('send', { act: 'send', cls: 'gbtn--accent', label: 'Send for approval' })}
          </div>


          <div class="detail__buy">
            ${btn('Buy this combo', { act: 'buy-combo' })}
            <span class="detail__who"><img src="${SHOWCASE.recipient}" alt="${esc(name)}"></span>
          </div>
        </div>

        <!-- The avatar's reply lands here: below the hero, so it is literally
             between Buy this combo and Shop this look, and directly under the
             avatar it points back up at. -->
        <div class="detail__reax" data-reax aria-live="polite"></div>

        ${approved ? `
          <p class="detail__comment">
            &ldquo;${esc(store.comment)}&rdquo; &mdash; ${esc(name)}
          </p>` : ''}

        <div class="shelf__head">
          <h3 class="shelf__title">Shop this look</h3>
          <span class="shelf__total" data-total>${money(total())} total</span>
        </div>

        <div class="shelf" data-shelf>${look.products.map(card).join('')}</div>
        <div class="detail__foot"></div>
      </div>
    </div>`);

  const shelf = $(node, '[data-shelf]');
  const render = $(node, '.detail__render');

  /* Swapping a slot changes the basket, so the total is recomputed with it. */
  const repaintShelf = () => {
    shelf.innerHTML = look.products.map(card).join('');
    $(node, '[data-total]').textContent = `${money(total())} total`;
  };

  /* ---- header + rail ---- */
  /* Leaving reverses the arrival: the render shrinks back into the card it
     grew out of. collapseInto falls back to a plain back() if the landing
     screen underneath has no matching card (arrived here another way). */
  $(node, '[data-act=back]').addEventListener('click', () => {
    collapseInto(
      $(node, '.detail__hero'),
      () => back({ transition: 'instant' }),
      '.fancard.is-front',
    );
  });
  $(node, '[data-act=more]').addEventListener('click', () => toast('More options'));
  $(node, '[data-act=save]').addEventListener('click', ev => {
    ev.currentTarget.classList.toggle('is-on');
    toast(ev.currentTarget.classList.contains('is-on') ? 'Saved' : 'Removed from saved');
  });
  $(node, '[data-act=download]').addEventListener('click', () => toast('Render downloaded'));

  /* Send confirms immediately and schedules the reaction; it does not
     navigate. The 15s wait is the point, and both branches of it (staying
     here, or going back to the feed) need the user free to move. */
  const sendBtn = $(node, '[data-act=send]');
  if (sendBtn) sendBtn.addEventListener('click', () => {
    sendStyle(look, store.activeTab);
    toast('Style has been sent', 1800, { top: true });
  });

  /* If the moment arrives while this screen is on top, the reply appears here
     rather than as a feed toast. Registering does not start anything — the
     timer belongs to reaction.js and is already running. */
  const reaxHost = $(node, '[data-reax]');
  const who = $(node, '.detail__who');
  let hasReply = false;

  /* Rebuilt rather than un-hidden, so the entrance animation replays every
     time it comes back. */
  const drawReply = () => {
    reaxHost.innerHTML =
      `<span class="reaxbub">${REACTION_TEXT} <span aria-hidden="true">${REACTION_EMOJI}</span></span>`;
    who.setAttribute('aria-expanded', 'true');
  };

  presentOn('detail', node, () => {
    hasReply = true;
    who.classList.add('is-live');
    who.setAttribute('role', 'button');
    who.setAttribute('tabindex', '0');
    who.setAttribute('aria-label', `Reply from ${name}`);
    drawReply();
  });

  /* Tapping the person toggles their reply away and back. Inert until there
     is actually a reply, so the avatar stays a plain identity marker. */
  const toggleReply = () => {
    if (!hasReply) return;
    if (reaxHost.firstElementChild) {
      reaxHost.innerHTML = '';
      who.setAttribute('aria-expanded', 'false');
    } else {
      drawReply();
    }
  };
  who.addEventListener('click', toggleReply);
  who.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    toggleReply();
  });

  const okBtn = $(node, '[data-act=approved]');
  if (okBtn) okBtn.addEventListener('click', () => toast(`${name} approved this look`));

  /* ---- buying ---- */
  const combo = $(node, '[data-act=buy-combo]');
  combo.addEventListener('click', async () => {
    combo.textContent = 'Placing order…';
    combo.disabled = true;
    await wait(900);
    combo.textContent = 'Ordered ✓';
    toast(`Combo ordered for ${name} · ${money(total())}`);
  });

  /* ---- shelf: tap to buy the piece, swap icon to refine that slot ---- */
  shelf.addEventListener('click', async ev => {
    const swapBtn = ev.target.closest('[data-swap]');
    const pcard = ev.target.closest('[data-slot]');
    if (!pcard) return;

    const slot = Number(pcard.dataset.slot);
    const product = look.products[slot];

    if (swapBtn) { openSwap(slot, product); return; }

    toast(`${product.name} ordered · ${money(product.price)}`);
  });

  /* One slot at a time — curated alternatives only, not a builder. */
  function openSwap(slot, product) {
    const options = SWAPS[product.kind] || SWAPS.top;
    const sheet = openSheet(`
      <div class="swap">
        <h3 class="swap__title">Swap the ${esc(product.kind === 'top' ? 'top' : product.kind)}</h3>
        <p class="swap__sub">Curated alternatives for this piece on ${esc(name)}.</p>
        <div class="swap__opts">
          ${options.map((o, i) => `
            <button class="swapopt ${o.name === product.name ? 'is-on' : ''}" data-opt="${i}">
              <span class="swapopt__img"><img src="${productPhoto(o.kind, o.name)}" alt=""></span>
              <span class="swapopt__meta">
                ${badgeFor(o.match)}
                <span class="swapopt__name">${esc(o.name)}</span>
                <span class="swapopt__price">₹${o.price.toLocaleString('en-IN')}</span>
              </span>
            </button>`).join('')}
        </div>
      </div>`, { solid: true });

    $$(sheet.content, '.swapopt').forEach(b => b.addEventListener('click', async () => {
      const chosen = options[Number(b.dataset.opt)];
      sheet.close();
      look.products[slot] = { ...chosen };
      repaintShelf();
      await rerender();
      toast(`${chosen.name} swapped in`);
    }));
  }

  /* The render is mocked: a brief re-render shimmer, then a new frame. */
  async function rerender() {
    const pool = looksFor(look.tab).map(l => l.img).filter(src => src !== render.getAttribute('src'));
    node.classList.add('is-rendering');
    await wait(750);
    if (pool.length) render.src = pool[Math.floor(Math.random() * pool.length)];
    node.classList.remove('is-rendering');
  }

  return node;
}

/* A real product in the outfit — buyable on its own. */
function card(p, i) {
  return `
    <article class="pcard" data-slot="${i}">
      <div class="pcard__img">
        <img src="${productPhoto(p.kind, p.name)}" alt="${esc(p.name)}">
        <button class="pcard__swap" data-swap aria-label="Swap this piece">${icons.swap}</button>
        <div class="pcard__badge">${badgeFor(p.match)}</div>
      </div>
      <h4>${esc(p.name)}</h4>
      <b>₹${p.price.toLocaleString('en-IN')}</b>
    </article>`;
}
