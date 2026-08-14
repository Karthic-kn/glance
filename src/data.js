/* Mock content for "Style for Someone Else". No backend.

   ASSET NAMING — every file in assets/img is named for the role it plays, so
   swapping artwork is a matter of dropping a new file over the old name and
   changing nothing here:

     splash-hero.webp          the splash background
     step2-example-good.webp   the accepted photo on "Add their photo"
     step2-example-bad.webp    the rejected photo on the same screen
     recipient-photo.webp      the person, on analysis / generating / detail
     look-<style>-<1..4>.webp  the four looks in each style tab
     product-<slot>-<1..3>.webp the three shots for each garment slot
     colour-<name>.webp        the colour-collection heroes

   Where one photograph used to serve two roles it now exists under both
   names, so replacing one never silently changes the other. */

const img = f => `assets/img/${f}`;

/* Photography for the rendered looks, keyed by style tab — four per tab. */
const SHOTS = {
  Elegant:     ['look-elegant-1',  'look-elegant-2',  'look-elegant-3',  'look-elegant-4'],
  Minimal:     ['look-minimal-1',  'look-minimal-2',  'look-minimal-3',  'look-minimal-4'],
  Bold:        ['look-bold-1',     'look-bold-2',     'look-bold-3',     'look-bold-4'],
  Boho:        ['look-boho-1',     'look-boho-2',     'look-boho-3',     'look-boho-4'],
  Y2K:         ['look-y2k-1',      'look-y2k-2',      'look-y2k-3',      'look-y2k-4'],
  Street:      ['look-street-1',   'look-street-2',   'look-street-3',   'look-street-4'],
};

/* Product photography, per garment slot. */
const PRODUCT_SHOTS = {
  top:      ['product-top-1',      'product-top-2',      'product-top-3'],
  jacket:   ['product-jacket-1',   'product-jacket-2',   'product-jacket-3'],
  trousers: ['product-trousers-1', 'product-trousers-2', 'product-trousers-3'],
  dress:    ['product-dress-1',    'product-dress-2',    'product-dress-3'],
  shoes:    ['product-shoes-1',    'product-shoes-2',    'product-shoes-3'],
  bag:      ['product-bag-1',      'product-bag-2',      'product-bag-3'],
  glasses:  ['product-glasses-1',  'product-glasses-2',  'product-glasses-3'],
};

/** Deterministic photo per product, so a given piece always looks the same. */
export function productPhoto(kind, name) {
  const set = PRODUCT_SHOTS[kind] || PRODUCT_SHOTS.top;
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return img(`${set[h % set.length]}.webp`);
}

/* Single-purpose shots, one per role. */
export const SHOWCASE = {
  splash:      img('splash-hero.webp'),
  /* A true headshot — no body at all, which is the whole point of the
     counter-example. It also has to differ from `recipient` below, or the
     rejected photo and the person being styled are the same face. */
  exampleBad:  img('step2-example-bad.webp'),
  exampleGood: img('step2-example-good.webp'),
  recipient:   img('recipient-photo.webp'),
};

/* ---- Landing feed sections -------------------------------------------
   Theme your style (colour collections): one editorial photograph carrying the hue, then the
   pieces that live in it. The `img` for each is chosen because the colour
   dominates the frame — the photograph IS the swatch, so there is no
   solid-colour rectangle anywhere in the section. */
const COLOUR_LIBRARY = [
  {
    id: 'terracotta', name: 'Terracotta', note: 'Warm clay, sun-baked neutrals',
    img: img('colour-terracotta.webp'), swatch: '#B4652C',
    items: [
      { name: 'Bomber Jacket',  price: 3899, shot: 'product-jacket-1' },
      { name: 'Suede Boot',     price: 4299, shot: 'product-shoes-1' },
      { name: 'Knit Sweater',   price: 2799, shot: 'product-trousers-3' },
      { name: 'Structured Bag', price: 2599, shot: 'product-bag-1' },
    ],
  },
  {
    id: 'denim', name: 'Denim', note: 'Washed indigo, everyday',
    img: img('colour-denim.webp'), swatch: '#3E6491',
    items: [
      { name: 'Straight Jeans', price: 2799, shot: 'product-trousers-2' },
      { name: 'Chambray Shirt', price: 1899, shot: 'product-jacket-3' },
      { name: 'Weekend Set',    price: 3499, shot: 'product-trousers-3' },
      { name: 'Canvas Sneaker', price: 2299, shot: 'product-shoes-2' },
    ],
  },
  {
    id: 'blush', name: 'Blush', note: 'Soft pinks, quiet warmth',
    img: img('colour-blush.webp'), swatch: '#C98A94',
    items: [
      { name: 'Ruffle Blouse',  price: 2199, shot: 'product-top-1' },
      { name: 'Satin Jogger',   price: 2499, shot: 'product-trousers-1' },
      { name: 'Wool Coat',      price: 5299, shot: 'product-jacket-2' },
      { name: 'Round Frames',   price: 1499, shot: 'product-glasses-1' },
    ],
  },
  {
    id: 'crimson', name: 'Crimson', note: 'High contrast, one loud piece',
    img: img('colour-crimson.webp'), swatch: '#B3252F',
    items: [
      { name: 'Runner',        price: 4299, shot: 'product-shoes-3' },
      { name: 'Leather Jacket', price: 5899, shot: 'product-jacket-2' },
      { name: 'Slip Dress',    price: 3299, shot: 'product-dress-2' },
      { name: 'Mini Bag',      price: 2199, shot: 'product-bag-2' },
    ],
  },
  {
    id: 'wine', name: 'Wine', note: 'Deep berry, evening weight',
    img: img('colour-wine.webp'), swatch: '#7A2A3C',
    items: [
      { name: 'Tulle Gown',    price: 6499, shot: 'product-dress-1' },
      { name: 'Strap Heel',    price: 3299, shot: 'product-shoes-2' },
      { name: 'Satin Clutch',  price: 1899, shot: 'product-bag-3' },
      { name: 'Wool Coat',     price: 5299, shot: 'product-jacket-1' },
    ],
  },
];

/* Which three colours each style tab leads with. The collections themselves
   stay colour-true — the photograph really is that hue — so the tab picks a
   SUBSET rather than recolouring anything. That way switching tabs changes
   what you see without any collection ever misdescribing its own image. */
const TAB_COLOURS = {
  Elegant:     ['wine', 'blush', 'terracotta'],
  Minimal:     ['denim', 'blush', 'terracotta'],
  Bold:        ['crimson', 'wine', 'denim'],
  Boho:        ['terracotta', 'blush', 'wine'],
  Y2K:         ['blush', 'crimson', 'denim'],
  Street:      ['denim', 'crimson', 'terracotta'],
};

/** The three colour collections shown under a given style tab. */
export function coloursFor(tab) {
  const ids = TAB_COLOURS[tab] || TAB_COLOURS.Boho;
  return ids.map(id => COLOUR_LIBRARY.find(c => c.id === id)).filter(Boolean);
}

/** Six hand-picked GARMENTS for a tab — individual products, not looks, so
    the grid is something you buy rather than a second carousel of outfits.
    Each tab carries three, so the next tab along supplies the other three. */
export function picksFor(tab) {
  const names = Object.keys(LOOKBOOK);
  const here = LOOKBOOK[tab] ? tab : 'Boho';
  const next = names[(names.indexOf(here) + 1) % names.length];

  const take = t => LOOKBOOK[t].products.map(p => ({
    name: p.name,
    kind: p.kind,
    price: p.price,
    match: p.match,
    img: productPhoto(p.kind, p.name),
  }));

  return [...take(here), ...take(next)].slice(0, 4);   // a 2x2 grid
}

/** Resolve a section item's named shot to its file. */
export const shotUrl = name => img(`${name}.webp`);

/** Every image the app can show, so they can be warmed into cache up front —
    see ui/preload.js. The feed alone is ~50 images; fetching them during the
    image-light onboarding screens is what stops them popping in on arrival. */
export function allImageUrls() {
  const urls = new Set();
  Object.values(SHOTS).flat().forEach(n => urls.add(img(`${n}.webp`)));
  Object.values(PRODUCT_SHOTS).flat().forEach(n => urls.add(img(`${n}.webp`)));
  COLOUR_LIBRARY.forEach(c => urls.add(c.img));
  Object.values(SHOWCASE).forEach(u => urls.add(u));
  return [...urls];
}

export const IDENTITIES = ['Male', 'Female'];
export const RELATIONSHIPS = ['Partner', 'Parent', 'Sibling', 'Friend'];

export const OCCASIONS = [
  'Date night', 'Festive', 'Work', 'Wedding', 'Casual', 'Travel', 'Party',
];

/* Screen 2 moods — deliberately a different list from the Screen 5 style tabs. */
export const MOODS = ['Fun', 'Romantic', 'Playful', 'Confident', 'Relaxed'];

/* Mocked attributes read off the uploaded photo. */
export const TRAITS = [
  'Brown Eyes', 'Medium Skintone', 'Neutral Colors', 'Casual Look', 'Oval Face',
];

/* Screen 5 style tabs: five mood-styles then four trends, one scrolling row. */
export const STYLE_TABS = [
  'Elegant', 'Minimal', 'Bold', 'Y2K', 'Street', 'Boho',
];

/** The tab a mood lands on — it becomes active and is moved to the front.
    Every value must exist in STYLE_TABS, or the mood would select a tab the
    user cannot see. */
export const MOOD_TAB = {
  Fun: 'Y2K',
  Romantic: 'Elegant',
  Playful: 'Bold',
  Confident: 'Minimal',
  Relaxed: 'Boho',
};

const P = (kind, name, price, match, colour) => ({ kind, name, price, match, colour });

/* Four looks per tab, each rendered by the matching photo in SHOTS. */
const LOOKBOOK = {
  Elegant: {
    looks: [
      { name: 'Evening Bloom',  why: 'Draped silk, deep berry tones' },
      { name: 'Soft Silhouette', why: 'Column line, muted shine' },
      { name: 'Velvet Hour',    why: 'Rich texture for low light' },
      { name: 'Quiet Grace',    why: 'Clean neckline, long drop' },
    ],
    products: [
      P('dress', 'Draped Silk Dress', 4299, 'exact', '#6d2f4f'),
      P('shoes', 'Strap Heels', 2799, 'similar90', '#2a1b2a'),
      P('bag', 'Satin Clutch', 1899, 'similar80', '#7d3a5c'),
    ],
  },
  Minimal: {
    looks: [
      { name: 'Blank Canvas',   why: 'Off-white, zero noise' },
      { name: 'Soft Neutral',   why: 'Warm greys, easy drape' },
      { name: 'Plain Speak',    why: 'One tone, good fabric' },
      { name: 'Still Life',     why: 'Matte cotton, clean hem' },
    ],
    products: [
      P('top', 'Heavy Cotton Tee', 1299, 'exact', '#d8d3c8'),
      P('trousers', 'Relaxed Trousers', 2099, 'exact', '#3a3a3e'),
      P('shoes', 'Canvas Low', 2399, 'similar90', '#f0efec'),
    ],
  },
  Bold: {
    looks: [
      { name: 'Signal Red',     why: 'One loud piece, rest quiet' },
      { name: 'High Contrast',  why: 'Saturated top, black base' },
      { name: 'Statement Cut',  why: 'Strong shoulder, sharp colour' },
      { name: 'Full Volume',    why: 'Colour blocking, clean shoes' },
    ],
    products: [
      P('jacket', 'Colour-Block Jacket', 4599, 'exact', '#c0392b'),
      P('trousers', 'Straight Jeans', 1999, 'similar90', '#1a1a1f'),
      P('shoes', 'Chunky Sneakers', 3299, 'exact', '#e8e4dc'),
    ],
  },
  Boho: {
    looks: [
      { name: 'Earthy Wanderer', why: 'Flowy linen, warm tones' },
      { name: 'Festival Free',   why: 'Loose layers, easy movement' },
      { name: 'Sunset Drift',    why: 'Amber palette, soft drape' },
      { name: 'Terra Ease',      why: 'Textured weave, relaxed fit' },
    ],
    products: [
      P('top', 'Linen Overshirt', 2499, 'exact', '#a9743f'),
      P('trousers', 'Wide-Leg Linen', 2299, 'similar90', '#6b5535'),
      P('bag', 'Woven Tote', 1799, 'similar80', '#8a6740'),
    ],
  },
  Y2K: {
    looks: [
      { name: 'Neon Rewind',    why: 'Playful pink, low rise' },
      { name: 'Chrome Candy',   why: 'Shine and saturation' },
      { name: 'Pixel Pop',      why: 'Bright colour, boxy cut' },
      { name: 'Retro Future',   why: 'Tinted lens, glossy finish' },
    ],
    products: [
      P('top', 'Cropped Baby Tee', 1199, 'exact', '#c65fa6'),
      P('trousers', 'Low-Rise Denim', 2599, 'similar90', '#4b6bd8'),
      P('glasses', 'Tinted Shades', 1399, 'similar80', '#c65fa6'),
    ],
  },
  Street: {
    looks: [
      { name: 'Concrete Layer', why: 'Oversized fit, grey tones' },
      { name: 'Off Grid',       why: 'Utility pockets, easy shape' },
      { name: 'Night Shift',    why: 'Dark palette, bold sole' },
      { name: 'Block Party',    why: 'Loose cut, clean sneaker' },
    ],
    products: [
      P('jacket', 'Oversized Hoodie', 2799, 'exact', '#2b2b30'),
      P('trousers', 'Cargo Pants', 2399, 'similar90', '#3f4a5a'),
      P('shoes', 'Court Sneakers', 3599, 'exact', '#d9d5cc'),
    ],
  },
};

/* Curated alternatives offered by the swap tray, per garment slot. */
export const SWAPS = {
  top: [
    P('top', 'Ribbed Knit', 1799, 'exact', '#8d7b5b'),
    P('top', 'Poplin Shirt', 2099, 'similar90', '#3f5f7a'),
    P('jacket', 'Cropped Jacket', 3499, 'similar80', '#6d2f4f'),
  ],
  jacket: [
    P('jacket', 'Quilted Overshirt', 3899, 'exact', '#3d4a3a'),
    P('jacket', 'Denim Trucker', 3199, 'similar90', '#3f5f8a'),
    P('top', 'Heavy Tee', 1299, 'similar80', '#d8d3c8'),
  ],
  trousers: [
    P('trousers', 'Wide Leg', 2399, 'exact', '#4a4a52'),
    P('trousers', 'Slim Chino', 1999, 'similar90', '#8a7a5e'),
    P('trousers', 'Pleated Trouser', 2699, 'similar80', '#26456d'),
  ],
  dress: [
    P('dress', 'Slip Dress', 3299, 'exact', '#6d2f4f'),
    P('dress', 'Wrap Dress', 3899, 'similar90', '#2f4f6d'),
    P('dress', 'Knit Midi', 2999, 'similar80', '#6b5535'),
  ],
  shoes: [
    P('shoes', 'Leather Loafer', 3799, 'exact', '#4a3524'),
    P('shoes', 'Low Sneaker', 2899, 'similar90', '#e8e4dc'),
    P('shoes', 'Ankle Boot', 4199, 'similar80', '#26201a'),
  ],
  bag: [
    P('bag', 'Structured Tote', 2599, 'exact', '#6b5535'),
    P('bag', 'Mini Shoulder', 2199, 'similar90', '#2b2b30'),
    P('bag', 'Canvas Carry', 1499, 'similar80', '#c8bda4'),
  ],
  glasses: [
    P('glasses', 'Round Frames', 1499, 'exact', '#2b2b30'),
    P('glasses', 'Wayfarer', 1699, 'similar90', '#17131a'),
    P('glasses', 'Tinted Aviator', 1899, 'similar80', '#6d2f4f'),
  ],
};

/** Looks for a tab, each resolved to the photo that renders it. */
export function looksFor(tab) {
  const key = LOOKBOOK[tab] ? tab : 'Boho';
  const t = LOOKBOOK[key];
  const shots = SHOTS[key];
  return t.looks.map((l, i) => ({
    id: `${key}-${i}`,
    tab: key,
    name: l.name,
    why: l.why,
    img: img(`${shots[i % shots.length]}.webp`),
    /* Cloned so a swap on one look never leaks into its siblings. */
    products: t.products.map(p => ({ ...p })),
  }));
}
