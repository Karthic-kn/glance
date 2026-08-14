/* Icon set matched to the existing Glance app (thin stroke, rounded caps). */

/* `extra` is placed first so it overrides the defaults that follow
   (in HTML, the first occurrence of a duplicated attribute wins). */
const s = (d, extra = '') =>
  `<svg ${extra} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
        stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

/* Solid-fill variant, used by the bottom navigation. */
const f = d => `<svg viewBox="0 0 24 24" fill="currentColor">${d}</svg>`;

export const icons = {
  back:      s('<path d="M15 5l-7 7 7 7"/>'),
  menu:      s('<path d="M4 8h16M4 14h13"/>'),
  plus:      s('<path d="M12 5v14M5 12h14"/>'),
  history:   s('<path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4"/>'),
  chevron:   s('<path d="M9 5l7 7-7 7"/>'),
  arrowRight:s('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  download:  s('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
  heart:     s('<path d="M12 20s-7-4.6-7-9.3A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7 2.7C19 15.4 12 20 12 20z"/>'),
  share:     s('<path d="M12 15V4M8 8l4-4 4 4M5 14v5h14v-5"/>'),
  thumbDown: s('<path d="M17 4.5h1.6A1.4 1.4 0 0 1 20 5.9v5.7a1.4 1.4 0 0 1-1.4 1.4H17z"/><path d="M17 13l-3.3 6.6a1.9 1.9 0 0 1-3.6-1.1l.6-2.9H5.9a1.9 1.9 0 0 1-1.9-2.3l1.2-5.5a1.9 1.9 0 0 1 1.9-1.3H17z"/>'),
  sparkle:   `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.5 5 4.5 9 10 10-5.5 1-9.5 5-10 10-.5-5-4.5-9-10-10 5.5-1 9.5-5 10-10z"/></svg>`,
  lock:      s('<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10"/>'),
  info:      s('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
  male:      s('<circle cx="10" cy="14" r="5.2"/><path d="M14.5 9.5L20 4M15 4h5v5"/>'),
  female:    s('<circle cx="12" cy="9" r="5.2"/><path d="M12 14.2V21M9 18.2h6"/>'),
  globe:     s('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 3 2.6 15 0 18-2.6-3-2.6-15 0-18z"/>'),
  chevDown:  s('<path d="M6 9l6 6 6-6"/>'),
  check:     s('<path d="M4 12.5l5.5 5.5L20 7"/>', 'stroke-width="2.2"'),
  close:     s('<path d="M6 6l12 12M18 6L6 18"/>'),
  bell:      s('<path d="M18 15.5V11a6 6 0 1 0-12 0v4.5L4.5 18h15z"/><path d="M10 18a2 2 0 0 0 4 0"/>'),
  more:      s('<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>'),
  swap:      s('<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>'),
  send:      s('<path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8z"/>'),
  thumbUp:   s('<path d="M7 19.5H5.4A1.4 1.4 0 0 1 4 18.1v-5.7A1.4 1.4 0 0 1 5.4 11H7z"/><path d="M7 11l3.3-6.6a1.9 1.9 0 0 1 3.6 1.1l-.6 2.9h4.8a1.9 1.9 0 0 1 1.9 2.3l-1.2 5.5a1.9 1.9 0 0 1-1.9 1.3H7z"/>'),

  /* Bottom navigation — solid glyphs, as in the existing Glance nav */
  home: f(`<path fill-rule="evenodd" d="M12.65 2.86a1 1 0 0 0-1.3 0L2.6 10.4a1 1 0 0 0 .65 1.76h1.1v7.3c0 .85.7 1.54 1.55 1.54h3.3v-5.35a2.8 2.8 0 0 1 5.6 0V21h3.3c.85 0 1.55-.7 1.55-1.55v-7.3h1.1a1 1 0 0 0 .65-1.75z"/>`),
  looks: f(`<path d="M8.35 3.5 4.6 4.93a1.5 1.5 0 0 0-.9 1.86l3.9 12.4c.2-.3.31-.66.31-1.05V4.62c0-.44.16-.84.44-1.15z"/>
            <path d="M10.6 3h7.9c.83 0 1.5.67 1.5 1.5v16.1l-5.45-3.02L9.1 20.6V4.5c0-.83.67-1.5 1.5-1.5z"/>`),
  saved: f(`<path d="M12 20.8c-.35 0-.7-.11-.98-.34C7.6 17.7 3.2 14 3.2 9.9A5 5 0 0 1 12 6.6a5 5 0 0 1 8.8 3.3c0 4.1-4.4 7.8-7.82 10.56-.28.23-.63.34-.98.34z"/>`),
  settings: f(
    [0, 45, 90, 135].map(a =>
      `<rect x="10.75" y="1.1" width="2.5" height="5" rx="1.25" transform="rotate(${a} 12 12)"/>
       <rect x="10.75" y="17.9" width="2.5" height="5" rx="1.25" transform="rotate(${a} 12 12)"/>`).join('') +
    `<path fill-rule="evenodd" d="M12 4.35a7.65 7.65 0 1 0 0 15.3 7.65 7.65 0 0 0 0-15.3zm0 4.8a2.85 2.85 0 1 1 0 5.7 2.85 2.85 0 0 1 0-5.7z"/>`),

  /* Settings rows */
  editLooks: s('<circle cx="10" cy="9" r="3.6"/><path d="M4.5 19c.7-3 2.9-4.6 5.5-4.6"/><path d="M19.6 12.4l-5 5-2.6.7.7-2.6 5-5z"/>'),
  newImage:  s('<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><circle cx="12" cy="11" r="1"/><path d="M9.5 14.5c1.6 1.3 3.4 1.3 5 0"/>'),
  stop:      s('<path d="M9 11V5.6a1.3 1.3 0 0 1 2.6 0V11M11.6 10.6V5a1.3 1.3 0 0 1 2.6 0v5.6M14.2 11V6.6a1.3 1.3 0 0 1 2.6 0V14a6 6 0 0 1-11.3 2.8L4 14.4a1.4 1.4 0 0 1 2.3-1.6L9 15.5"/>'),
  feedback:  s('<path d="M20 14.5a2.5 2.5 0 0 1-2.5 2.5H9l-4 3v-3H6.5A2.5 2.5 0 0 1 4 14.5v-7A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>'),
  tv:        s('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8.5 20.5h7"/>'),
  trash:     s('<path d="M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7M6.5 7l.8 12.1A1.5 1.5 0 0 0 8.8 20.5h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7"/>'),
  shield:    s('<path d="M12 3.5l7 2.7v5.4c0 4.2-2.9 7.4-7 8.9-4.1-1.5-7-4.7-7-8.9V6.2z"/>'),
  gift:      s('<rect x="4" y="9.5" width="16" height="10.5" rx="1.6"/><path d="M3.2 6.5h17.6v3H3.2zM12 6.5V20"/><path d="M12 6.5S10.8 3 8.8 3a2 2 0 0 0 0 4M12 6.5S13.2 3 15.2 3a2 2 0 0 1 0 4"/>'),
  connect:   s('<circle cx="9" cy="8.5" r="3.4"/><path d="M3.5 19.5c0-3.2 2.5-5.2 5.5-5.2 1.2 0 2.3.3 3.2.9"/><path d="M17.5 13v6M14.5 16h6"/>'),
};
