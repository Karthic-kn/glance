# Glance — Style for Someone Else

A mobile-first web prototype of a Glance AI feature: you pick clothes **for another
person**, see every look rendered on their photo, and optionally send it to them for a
reaction before you buy.

Zero dependencies. Vanilla ES modules, no framework, no build step to run it.

---

## Running it

**Double-click `start.command`**, or from a terminal:

```bash
python3 serve.py
```

Then open **http://localhost:4321**.

> **Opening `index.html` directly will not work.** The app is ES modules, and browsers
> block module loading over `file://`. It has to be served over HTTP — which is all
> `serve.py` does (`http.server` with caching disabled, because otherwise edits under
> `src/` don't show up on reload).

Best viewed at a phone size — 375×812, 390×844, 393×852. On a wide desktop window the
app presents itself inside a 390px phone frame; the interface is never re-laid-out for
desktop.

To produce the single-file build:

```bash
python3 build_artifact.py
```

That inlines every module, stylesheet, font and image into one self-contained HTML file
in `dist/` (~2.2 MB) that runs from `file://` with no server.

---

## The flow

Seven screens, one linear path, with one loop back at the end.

```
1 Splash
      │  dissolve
      ▼
2 Who + context ......... name · identified as · relationship · consent
      │  cross-fade
      ▼
3 Add their photo ....... good vs bad example, simulated upload
      │  cross-fade
      ▼
4 What we got ........... detected traits, occasion + mood chips
      │  dissolve — their photo FLIES into the next screen
      ▼
5 Generating ............ circular crop, scan sweep, countdown
      │  auto-advance (replace, so Back can't re-enter the flow)
      ▼
6 Landing ............... the feed, scoped to that person
      │  the tapped card's photo EXPANDS into the hero
      ▼
7 Style + Buy ........... the look on them, shop the pieces
      │  Back — the hero SHRINKS back into its card
      └──────────────────► 6 Landing
```

### Screen 6 — Landing

One continuous scrolling feed, entirely governed by the style tab at the top:

- **Header** — "Style for {name}"
- **Style tabs** — Elegant · Minimal · Bold · Y2K · Street · Boho. A single stroked SVG
  path draws both the divider and the active tab's outline, so there is no join to show
  as a nick at the corners. It animates between tabs.
- **Top picks** — a fanned deck of 4 look cards. Every card is the same size in the same
  place; the fan comes entirely from `rotate()` about a pivot *below* the stack, so the
  arc, the sideways spread and the drop-off of the outer cards all fall out of one
  transform. Drag to spin, tap the chevron to open.
- **Theme your style** — colour collections (Terracotta · Denim · Blush · Crimson ·
  Wine), each with a hero shot and a rail of products.
- **Hand-picked** — a 2×2 grid of individual garments.

Switching the tab repaints *all* of it, not just the carousel.

### Screen 7 — Style + Buy

The look rendered on the recipient, with the actions in one column down the right:
save · download · **send** · and the recipient's avatar. All 48px, evenly spaced.
Below the fold: "Shop this look" — each piece buyable on its own, each swappable for a
curated alternative via a bottom sheet.

---

## Send → timed reaction

The one asynchronous piece of the product.

```
USER TAPS SEND
      │
      ├─► "Style has been sent"  (toast, top of screen)
      │
      └─► 10-second timer starts
                │
      ┌─────────┴─────────┐
      ▼                   ▼
STAYS ON DETAIL      GOES BACK TO LANDING
      │                   │
      ▼                   ▼
 chat bubble          feed toast
 from the avatar      👍 This style looks cool
 "This style               │
  looks cool 👍"           ├─ tap    → opens that style
                           ├─ swipe  → left / right / up dismisses
                           └─ 15s    → dismisses itself
```

The reaction appears **wherever the user happens to be** when the ten seconds are up,
and a single Send produces exactly one reaction no matter how much they navigate in
between. Tapping the avatar on the detail screen toggles the bubble away and back.

### Why the timer lives outside the screens

The router builds each screen from a factory and **destroys the node on navigation**.
A timer started inside `detail()` would restart on every arrival and be orphaned on
every departure — precisely the two failure modes this flow must not have.

So what persists is a **timestamp on the store**, and the timer lives in `reaction.js`:

```js
store.sent = { look, tab, sentAt, dueAt }   // null once consumed
```

Nothing is keyed off "a component mounted"; the question is always *is `Date.now()` past
`dueAt`*. Screens register as presenters, and whichever is on top when the moment
arrives gets to show it. `store.sent` is cleared **before** the presenter runs, so one
send can only ever yield one reaction. A second Send overwrites the record and re-arms
the single timer rather than stacking another beside it.

---

## Motion

| where | what |
|---|---|
| 1 → 2 | staged dissolve — one screen's content empties as the next fills |
| 2 ↔ 3 ↔ 4 | cross-fade |
| 4 → 5 | dissolve, and the recipient's photo flies across and **rounds into a circle** |
| 5 → 6 | fade (via `replace`, so the onboarding flow can't be re-entered) |
| 6 ↔ 7 | shared-element: the card's photo grows into the hero, and shrinks back on Back |

Back **mirrors** forward: the symmetric transitions replay with the two screens simply
swapping roles, so leaving a screen looks like arriving at it, reversed.

The three shared-element morphs live in `ui/morph.js`. Each lays the flying copy out at
the **destination** rect and animates a transform back to identity — so the landing end,
the one that has to be seamless, is exact.

---

## Layout

```
index.html                 phone-frame shell
serve.py                   dev server (no-cache)
build_artifact.py          single-file bundler
assets/
  img/                     54 photographs (WebP), named for their role
  credits/                 Unsplash photo IDs for attribution
src/
  main.js                  boot + screen registry
  router.js                screen stack, named transitions, toasts
  state.js                 the store
  reaction.js              the Send → reaction state machine (no DOM)
  data.js                  looks, products, colour collections, copy
  ui/
    morph.js               expandInto · moveInto · collapseInto
    reactoast.js           the landing reaction toast (swipe, tap, expiry)
    preload.js             warms all imagery into cache during onboarding
    components.js          buttons, chips, headings, badges
    sheet.js · icons.js · dom.js · timer.js
  screens/
    splash · who · photo · analysis · generating · landing · detail
  styles/
    tokens.css             design tokens — colour, type, radius, motion
    base.css · components.css · screens.css
```

### Assets

Every image is **named for the role it plays**, so any of them can be swapped by
dropping a new file over it — no code change:

```
look-<style>-<n>.webp   the four looks in each style deck
colour-<name>.webp      the colour-collection heroes
product-<kind>-<n>.webp garment shots
splash-hero · step2-example-good / -bad · recipient-photo
```

The colour heroes own their own files deliberately. They used to borrow from the style
decks, which meant restyling a deck silently broke a colour hero.

### Design system

- **Shape** — the pill is reserved for *actions*; anything you choose from or type into
  takes the soft rectangle. That single contrast is what stops the UI reading as pill
  soup.
- **Colour** — monochrome dark first; cream is the primary action; purple is spent only
  on AI moments (generating, send); green only on the recipient's reaction.
- **Blur** — only on controls sitting *on* a photograph, via `--over-*` tokens that
  desaturate hard first, so a saturated frame can't tint them.

---

## Notes and known state

- Generation, upload and approval are **simulated** with realistic delays. There is no
  backend and no AI.
- Photography is stock (Unsplash — IDs in `assets/credits/`), not Glance-generated.
- `src/screens/handoff.js` is **unwired**. It was the old approval screen; the Send
  redesign replaced it and nothing navigates there any more, so it is excluded from the
  bundle. Its styles are parked in `screens/handoff.unused.css`. Consequently
  `store.approved` / `store.comment` and the "approved" branch of the detail screen can
  no longer be reached, and `unwindTo()` in the router has no caller.
- The `split` transition is defined in the router but currently unused.
- **Performance**: imagery is WebP, right-sized to ~2x its display size (~1.6 MB total,
  down from 3.2 MB as JPEG). `ui/preload.js` fetches the whole set in the background
  during the image-light onboarding screens, so the feed and detail render with no
  per-image pop-in on a static host. The inlined build is ~2.2 MB — one request, then
  every image is instant.
