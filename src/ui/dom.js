/* Tiny DOM helpers — keeps screen modules declarative without a framework. */

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const $  = (root, sel) => root.querySelector(sel);
export const $$ = (root, sel) => [...root.querySelectorAll(sel)];

/** Attach a click handler with a light haptic-ish press feel. */
export function on(node, sel, handler) {
  $$(node, sel).forEach(n => n.addEventListener('click', ev => handler(ev, n)));
}

export const wait = ms => new Promise(r => setTimeout(r, ms));

/** Escape user-supplied text before it goes into a template string. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** mm:ss */
export const clock = sec =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/** Wrap chosen words in <em> so section headings get the Glance purple accent. */
export function accent(text, words) {
  let out = esc(text);
  words.forEach(w => {
    out = out.replace(new RegExp(`\\b(${w})\\b`, 'i'), '<em>$1</em>');
  });
  return out;
}

/** Staggered entrance for a list of nodes. */
export function stagger(nodes, step = 70, from = 10) {
  nodes.forEach((n, i) => {
    n.style.opacity = '0';
    n.style.transform = `translateY(${from}px)`;
    n.style.transition = 'opacity .5s var(--ease-out), transform .5s var(--ease-out)';
    setTimeout(() => { n.style.opacity = '1'; n.style.transform = 'none'; }, 60 + i * step);
  });
}
