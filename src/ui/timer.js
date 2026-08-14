import { clock } from './dom.js';

/** Counts down inside a node; stops itself once the screen is detached. */
export function countdown(screen, target, seconds, onEnd) {
  let left = seconds;
  target.textContent = clock(left);
  const id = setInterval(() => {
    if (!screen.isConnected) return clearInterval(id);
    left -= 1;
    target.textContent = clock(Math.max(0, left));
    if (left <= 0) { clearInterval(id); onEnd && onEnd(); }
  }, 1000);
  return () => clearInterval(id);
}
