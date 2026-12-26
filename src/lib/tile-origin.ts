// The shape that was last pressed, so a site's panel can open out of it and shut back into it.

export type TileOrigin = { el: HTMLElement; image: string | null };
let last: TileOrigin | null = null;

export function rememberTile(link: HTMLElement) {
  const el = link.closest<HTMLElement>(".shape") ?? link.querySelector<HTMLElement>(".shape") ?? link;
  last = { el, image: el.querySelector("img")?.currentSrc || null };
}
export const lastTile = () => last;

/** The slit of the last pressed shape, as an inset of `panel`; undefined when it is gone or off screen. */
export function insetFromTile(panel: HTMLElement): string | undefined {
  if (!last?.el.isConnected) return;
  const a = { l: panel.offsetLeft, t: panel.offsetTop, w: panel.offsetWidth, h: panel.offsetHeight };
  const b = last.el.getBoundingClientRect();
  if (!b.width || b.bottom < 0 || b.top > window.innerHeight) return;
  const inset = [b.top - a.t, a.l + a.w - b.right, a.t + a.h - b.bottom, b.left - a.l].map((n) => `${Math.round(Math.max(0, n))}px`);
  return `inset(${inset.join(" ")} round 60px)`;
}
