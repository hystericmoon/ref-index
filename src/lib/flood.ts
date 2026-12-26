import { flushSync } from "react-dom";

/**
 * Makes a change that recolours the page (section, day or night) spread out from the button that caused it.
 * Browsers without view transitions, and people who asked for less motion, get the change at once.
 */
export function flood(from: Element | null, change: () => void) {
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change();
    return;
  }
  const r = from?.getBoundingClientRect();
  const root = document.documentElement.style;
  root.setProperty("--fx", `${r ? r.left + r.width / 2 : window.innerWidth / 2}px`);
  root.setProperty("--fy", `${r ? r.top + r.height / 2 : 0}px`);
  // A second press during a flood skips the first one; its promises then reject, which is fine.
  const t = document.startViewTransition(() => flushSync(change));
  t.ready.catch(() => {});
  t.finished.catch(() => {});
}
