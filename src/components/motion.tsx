"use client";

// The site's small moving pieces. All of them are the logo's own parts: its star, its letters, its slits.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LOGO_LETTERS, LOGO_VIEWBOX } from "@/lib/logo";
import { cn } from "@/lib/utils";

const O = LOGO_LETTERS[0][1];
const STAR = O.slice(O.lastIndexOf("M"));

/** The footnote star on its own. */
export function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="10 12 80 78" fill="currentColor" aria-hidden="true" className={className}>
      <path d={STAR} />
    </svg>
  );
}

/** A small turning star for "working on it" moments. */
export function Spinner({ label }: { label: string }) {
  return (
    <span role="img" aria-label={label} className="inline-flex">
      <Star className="star-spin size-5" />
    </span>
  );
}

/** The whole logo, squashing letter by letter while something bigger loads. */
export function LogoLoader({ label, className }: { label: string; className?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} fill="currentColor" fillRule="evenodd" role="img" aria-label={label} className={cn("squash overflow-visible dark:text-lime", className)}>
      {LOGO_LETTERS.map(([x, d], i) => (
        <g key={x} transform={`translate(${x} 0)`} style={{ "--i": i } as React.CSSProperties}>
          <path d={d} />
        </g>
      ))}
    </svg>
  );
}

/** Filter chip: the star rolls in when it is on. */
export function Chip({ on, onClick, title, children, className }: { on: boolean; onClick: () => void; title?: string; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      title={title}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center rounded-full bg-card px-4 text-[15px] font-medium whitespace-nowrap text-card-foreground transition-[background-color,color,scale] duration-200 active:scale-95 aria-pressed:bg-foreground aria-pressed:text-background",
        className,
      )}
    >
      <Star className="chip-star h-4 shrink-0" />
      {children}
    </button>
  );
}

/** Two or three choices in one pill; a solid drop slides under the chosen one, stretching on the way. */
export function SlideSwitch<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const place = () => {
      const on = box.current?.querySelector<HTMLElement>("[aria-pressed=true]");
      const el = drop.current;
      if (!on || !el) return;
      const next = { left: on.offsetLeft, right: on.offsetLeft + on.offsetWidth };
      const goingRight = next.left > parseFloat(el.style.left || "0");
      // The leading edge moves first, so the drop stretches and then catches up.
      const [lead, trail] = ["260ms", "480ms"];
      el.style.transitionDuration = goingRight ? `${trail}, ${lead}` : `${lead}, ${trail}`;
      el.style.left = `${next.left}px`;
      el.style.right = `${box.current!.offsetWidth - next.right}px`;
      el.style.opacity = "1";
    };
    place();
    const ro = new ResizeObserver(place);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [value]);
  return (
    <div ref={box} role="group" aria-label={label} className="relative inline-flex w-fit shrink-0 rounded-full bg-card p-1 text-card-foreground">
      <span ref={drop} aria-hidden="true" className="absolute inset-y-1 rounded-full bg-foreground opacity-0 transition-[left,right] ease-snap motion-reduce:transition-none" />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className="relative min-h-11 rounded-full px-4 text-[15px] font-medium whitespace-nowrap transition-colors duration-200 aria-pressed:bg-foreground aria-pressed:text-background sm:min-h-10"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Text that flips over letter by letter when it changes, like a departures board. */
export function FlipText({ text }: { text: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (text === shown) return;
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    const spans = Array.from(el.children) as HTMLElement[];
    const outs = spans.map((s, i) => s.animate([{ transform: "none" }, { transform: "rotateX(90deg)" }], { duration: 130, delay: i * 18, easing: "ease-in", fill: "forwards" }));
    const t = setTimeout(() => {
      outs.forEach((a) => a.cancel());
      setShown(text);
      requestAnimationFrame(() =>
        Array.from(el.children).forEach((s, i) => s.animate([{ transform: "rotateX(-90deg)" }, { transform: "none" }], { duration: 160, delay: i * 18, easing: "ease-out", fill: "backwards" })),
      );
    }, 130 + spans.length * 18);
    return () => clearTimeout(t);
  }, [text, shown]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={box} aria-hidden="true" className="inline-flex [perspective:300px]">
        {Array.from(shown, (c, i) => (
          <span key={i} className="inline-block whitespace-pre">
            {c}
          </span>
        ))}
      </span>
    </>
  );
}

/** Nothing found: two shut shapes look at the pointer. */
export function Watchers({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const look = (e: PointerEvent) => {
      for (const eye of box.current?.querySelectorAll<HTMLElement>(".watcher") ?? []) {
        const r = eye.getBoundingClientRect();
        const dx = e.clientX - r.left - r.width / 2;
        const dy = e.clientY - r.top - r.height / 2;
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, d / 200) * r.width * 0.2;
        eye.style.setProperty("--ex", `${(dx / d) * reach}px`);
        eye.style.setProperty("--ey", `${(dy / d) * reach * 0.8}px`);
      }
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => window.removeEventListener("pointermove", look);
  }, []);
  return (
    <div className="flex flex-col items-center gap-6 py-14 text-center">
      <div ref={box} aria-hidden="true" className="flex gap-3">
        <span className="watcher"><i /></span>
        <span className="watcher"><i /></span>
      </div>
      {children}
    </div>
  );
}

/** Back to the top. The star rolls as the page scrolls, as if it were being pushed along. */
export function Roller() {
  const ref = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const roll = () => {
      setShown(window.scrollY > 900);
      // Rests on top of the footer's logo rather than over it.
      const stop = document.querySelector("[data-roller-stop]")?.getBoundingClientRect().top;
      ref.current?.style.setProperty("--lift", `${-Math.max(0, window.innerHeight - (stop ?? Infinity))}px`);
      if (!still) ref.current?.style.setProperty("--turn", `${window.scrollY * 0.6}deg`);
    };
    roll();
    window.addEventListener("scroll", roll, { passive: true });
    return () => window.removeEventListener("scroll", roll);
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      aria-label="Back to top"
      inert={!shown}
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      className={cn(
        "fixed right-4 bottom-[calc(1rem-var(--lift,0px))] z-40 size-14 rounded-full bg-foreground text-background ring-4 ring-background transition-[translate] duration-500 ease-snap motion-reduce:transition-none",
        !shown && "translate-x-24",
      )}
    >
      <Star className="m-auto size-9 rotate-(--turn)" />
    </button>
  );
}
