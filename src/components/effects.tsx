"use client";

// The site's motion pieces, built on the libraries.dev packages (MIT):
// border-beam for glowing edges, thinking-orbs for loading, liquid-gooey for switches.
// None of them is in the first download: the beam loads on first use, the gooey switch when the
// browser is idle, the orb when something is loading;
// until it arrives the plain element shows (no beam, a plain pill, an empty orb box).

import { useTheme } from "next-themes";
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Lib<T> = { subscribe: (onChange: () => void) => () => void; get: () => T | null };

/** When the main thread is free (falls back to a short timer where requestIdleCallback is missing). */
function whenIdle(run: () => void) {
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 1500);
}

/**
 * A library imported on first use in the browser; every component using it re-renders once it's in.
 * `idle` waits until the browser is idle, so decoration never competes with the first paint.
 */
function lazyLib<T>(load: () => Promise<T>, { idle = false } = {}): Lib<T> {
  let mod: T | null = null;
  let started = false;
  const listeners = new Set<() => void>();
  const start = () =>
    load().then((m) => {
      mod = m;
      listeners.forEach((l) => l());
    });
  return {
    subscribe(onChange) {
      listeners.add(onChange);
      if (!started) {
        started = true;
        if (idle) whenIdle(start);
        else start();
      }
      return () => listeners.delete(onChange);
    },
    get: () => mod,
  };
}

const none = () => null;
const noSubscribe = () => () => {};

/** The library once loaded; null on the server, during hydration and while it downloads. Pass `wanted=false` to not load it yet. */
function useLib<T>(lib: Lib<T>, wanted = true) {
  return useSyncExternalStore(wanted ? lib.subscribe : noSubscribe, lib.get, none);
}

const beamLib = lazyLib(() => import("border-beam"));
const orbLib = lazyLib(() => import("thinking-orbs"));
const gooeyLib = lazyLib(() => import("liquid-gooey"), { idle: true });

type BeamProps = Omit<ComponentProps<typeof import("border-beam").BorderBeam>, "theme"> & { children: ReactNode };

/**
 * The beam's palette follows the site theme (it defaults to dark-only). The theme is only
 * known in the browser, so the beam joins after hydration; until then the child shows plain.
 */
export function Beam({ children, ...props }: BeamProps) {
  const { resolvedTheme } = useTheme();
  // The beam only shows while active (search focused or busy), so it downloads the first time it's needed.
  const lib = useLib(beamLib, Boolean(props.active));
  // The beam is a layer over the child, never a wrapper around it: wrapping when the library arrives
  // would rebuild the child, and a search box being typed in would lose its cursor.
  return (
    <div className="relative">
      {children}
      {lib && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <lib.BorderBeam theme={resolvedTheme === "light" ? "light" : "dark"} style={{ height: "100%" }} {...props}>
            {/* The beam copies its corner radius from this stand-in. */}
            <div className="size-full rounded-full" />
          </lib.BorderBeam>
        </div>
      )}
    </div>
  );
}

type OrbState = ComponentProps<typeof import("thinking-orbs").ThinkingOrb>["state"];

/** A small dotted orb for "working on it" moments. Static under reduced motion. */
export function Orb({ label, size = 20, state = "searching" }: { label: string; size?: 20 | 64; state?: OrbState }) {
  const lib = useLib(orbLib);
  if (!lib) return <span role="img" aria-label={label} className="block shrink-0" style={{ width: size, height: size }} />;
  return <lib.ThinkingOrb state={state} size={size} aria-label={label} />;
}

type Rect = { left: number; top: number; width: number; height: number };

/**
 * A pill switch whose selection is a liquid drop that slides between options.
 * Buttons stay real buttons (aria-pressed); the liquid is decoration behind them.
 */
export function LiquidSwitch<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const buttons = useRef(new Map<T, HTMLButtonElement>());
  const [rect, setRect] = useState<Rect | null>(null);
  const gooey = useLib(gooeyLib);
  const Liquid = gooey?.Liquid;

  useLayoutEffect(() => {
    const measure = () => {
      const el = buttons.current.get(value);
      if (el) setRect({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [value]);

  return (
    <div role="group" aria-label={label} className={cn("relative inline-flex w-fit max-w-full flex-wrap gap-0.5 rounded-full bg-muted p-1", className)}>
      {rect && Liquid && (
        // Liquid sets its own position: relative, so a separate layer pins it behind the buttons.
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Liquid
          className="size-full"
          fill="var(--pill)"
          shadow="0 1px 2px rgba(0,0,0,.18), inset 0 0 0 1px rgba(127,127,127,.18)"
          blur={6}
          contrast={18}
        >
          <Liquid.Item effect="move" move={{ springiness: 0.55, trail: 0.5 }}>
            <div
              className="absolute top-0 left-0 rounded-full transition-[transform,width,height] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: rect.width, height: rect.height, transform: `translate(${rect.left}px, ${rect.top}px)` }}
            />
          </Liquid.Item>
        </Liquid>
        </div>
      )}
      {options.map((option) => (
        <button
          key={option.value}
          ref={(el) => {
            if (el) buttons.current.set(option.value, el);
            else buttons.current.delete(option.value);
          }}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "relative z-10 min-h-11 rounded-full px-3.5 text-sm font-medium text-muted-foreground transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:min-h-9",
            value === option.value && "text-foreground",
            // Before the first measurement (server render) and while the liquid loads, mark the choice plainly.
            value === option.value && !(rect && Liquid) && "bg-[var(--pill)] shadow-sm",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
