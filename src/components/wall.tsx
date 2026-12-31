"use client";

import { useEffect, useRef, type RefObject } from "react";

type Tile = { o: number; gone: number; dx: number; dy: number; wait: number; css?: string };

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** After this long without anyone moving, the wall holds still and stops using the processor. */
const DOZE_MS = 20_000;

/**
 * Brings a `.wall` of `.shape` items to life: slits widen towards the pointer, and on touch screens
 * whatever is in the middle of the screen opens. `rest` is how open shapes are when nobody is near.
 * `shut` slams them all closed (used while new results load). `on` says the wall is on the page, so it
 * starts again each time the wall comes back. Written straight to the DOM: React never
 * re-renders for it. Under reduced motion it does nothing and the CSS shows every shape half open.
 */
export function useWall(ref: RefObject<HTMLElement | null>, items: unknown, { rest, shut, on }: { rest: number; shut: boolean; on: boolean }) {
  const mood = useRef({ rest, shut });
  const wake = useRef(() => {});
  const refresh = useRef(() => {});

  useEffect(() => {
    mood.current = { rest, shut };
    wake.current();
  }, [rest, shut]);

  useEffect(() => {
    const root = ref.current;
    if (!on || !root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const touch = window.matchMedia("(hover: none)").matches;
    const tiles = new Map<HTMLElement, Tile>();
    const near = new Set<HTMLElement>();
    let pointer: [number, number] | null = null;
    let input = performance.now();
    let last = 0;
    let frame = 0;

    const run = (now: number) => {
      const dt = Math.min(50, now - last || 16);
      last = now;
      const k = 1 - Math.exp(-dt / 95);
      const { rest, shut } = mood.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const reach = Math.max(230, vw * 0.22);
      const awake = now - input < DOZE_MS;
      // With nobody there, an invisible visitor strolls along the wall.
      const at = pointer ?? (touch ? null : [vw * (0.5 + 0.44 * Math.sin(now / 2300)), vh * (0.62 + 0.28 * Math.sin(now / 1500 + 1))]);
      const active = document.activeElement;
      const focused = active?.matches(":focus-visible") ? active.closest<HTMLElement>(".shape") : null;
      let moving = !touch && !pointer && awake;

      // Read every position first, then write, so the browser lays the wall out once a frame.
      const single = vw < 640;
      const boxes = Array.from(near, (el) => [el, el.getBoundingClientRect()] as const);
      for (const [el, b] of boxes) {
        const t = tiles.get(el)!;
        const cx = b.left + b.width / 2;
        const cy = b.top + b.height / 2;
        let to = rest;
        let dx = 0;
        let dy = 0;
        if (at) {
          const inside = pointer && at[0] >= b.left && at[0] < b.right && at[1] >= b.top && at[1] < b.bottom;
          const close = clamp(1 - Math.hypot(at[0] - cx, at[1] - cy) / reach);
          to = inside ? 1 : Math.max(rest, rest + close ** 1.4 * (0.62 - rest));
          dx = clamp((cx - at[0]) / reach, -1, 1);
          dy = clamp((cy - at[1]) / reach, -1, 1);
        } else if (touch) {
          // The middle of the screen, a little above centre where the eye is.
          const off = Math.abs(cy - vh * 0.48);
          const x = clamp(1.45 - off / (b.height * 0.95));
          to = Math.max(rest, x * x * (3 - 2 * x));
          dy = clamp((cy - vh / 2) / vh, -1, 1);
        }
        if (el === focused) to = 1;
        const closed = shut || now < t.wait;
        if (closed) to = 0;
        const o = t.o + (to - t.o) * k;
        const gone = t.gone + ((closed ? 1 : 0) - t.gone) * k;
        if (Math.abs(o - t.o) > 0.0004 || Math.abs(gone - t.gone) > 0.0004 || now < t.wait) moving = true;
        t.o = o;
        t.gone = gone;
        t.dx += (dx - t.dx) * k;
        t.dy += (dy - t.dy) * k;
        // Most shapes are standing still at any moment; touching their styles would make the browser redo them all.
        const css = `${o.toFixed(3)} ${gone.toFixed(3)} ${t.dx.toFixed(2)} ${t.dy.toFixed(2)}`;
        if (css === t.css) continue;
        t.css = css;
        el.style.setProperty("--o", o.toFixed(4));
        el.style.setProperty("--gone", gone.toFixed(3));
        el.style.setProperty("--dx", t.dx.toFixed(3));
        el.style.setProperty("--dy", t.dy.toFixed(3));
        // One shape to a line (phones) has no neighbours to take room from, and resizing re-lays out the whole wall.
        if (!single) el.style.flexGrow = (1 + 7 * o ** 3).toFixed(3);
      }
      frame = moving && near.size ? requestAnimationFrame(run) : 0;
    };
    const start = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(run);
    };
    const onInput = () => {
      input = performance.now();
      start();
    };
    wake.current = onInput;

    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) near.add(e.target as HTMLElement);
          else near.delete(e.target as HTMLElement);
        }
        start();
      },
      { rootMargin: "80px 0px" },
    );
    let first = true;
    refresh.current = () => {
      const now = performance.now();
      const live = new Set(root.querySelectorAll<HTMLElement>(":scope > .shape"));
      for (const el of tiles.keys()) {
        if (live.has(el)) continue;
        tiles.delete(el);
        near.delete(el);
        seen.unobserve(el);
      }
      let n = 0;
      for (const el of live) {
        if (tiles.has(el)) continue;
        // The server's shapes are already ajar; later ones arrive shut and open one after another.
        tiles.set(el, first ? { o: 0.1, gone: 0, dx: 0, dy: 0, wait: 0 } : { o: 0, gone: 1, dx: 0, dy: 0, wait: now + Math.min(n++, 24) * 28 });
        if (!first) {
          el.style.setProperty("--o", "0");
          el.style.setProperty("--gone", "1");
        }
        seen.observe(el);
      }
      first = false;
      onInput();
    };
    refresh.current();

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer = [e.clientX, e.clientY];
      onInput();
    };
    const onLeave = () => {
      pointer = null;
      onInput();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onInput, { passive: true });
    window.addEventListener("resize", onInput);
    root.addEventListener("focusin", onInput);
    root.addEventListener("focusout", onInput);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onInput);
      window.removeEventListener("resize", onInput);
      root.removeEventListener("focusin", onInput);
      root.removeEventListener("focusout", onInput);
      wake.current = () => {};
      refresh.current = () => {};
    };
  }, [ref, on]);

  useEffect(() => refresh.current(), [items]);
}

/** Empty items that keep the last line's shapes the same width as the rest. */
export function WallFill() {
  return Array.from({ length: 6 }, (_, i) => <li key={`fill-${i}`} aria-hidden="true" className="wall-fill" />);
}
