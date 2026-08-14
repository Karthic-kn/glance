/* Warm imagery into the browser cache ahead of when a screen needs it.

   On a static host (GitHub Pages) each screen would otherwise fetch its own
   images only as it mounts, so the feed's ~50 photographs visibly pop in when
   you first reach it. The flow opens with several image-light screens — splash,
   who, photo, analysis, the generating countdown — which is ample time to fetch
   everything in the background first.

   In the inlined single-file build these URLs are already data: URIs, so this
   costs nothing there — the decode is instant and no request is made. */

export function preloadImages(urls, lanes = 4) {
  let i = 0;
  const pump = () => {
    if (i >= urls.length) return;
    const im = new Image();
    // Chain to the next as each finishes (success OR failure), so a single
    // broken URL can't stall the queue and we never open 50 sockets at once.
    im.onload = im.onerror = pump;
    im.decoding = 'async';
    im.src = urls[i++];
  };
  for (let k = 0; k < lanes; k++) pump();
}
