"use client";

import { useTheme } from "next-themes";
import { useRef } from "react";
import { flood } from "@/lib/flood";

/** Day and night: the eye blinks, then the other colour floods out of it. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const eye = useRef<HTMLSpanElement>(null);

  function toggle() {
    const el = eye.current;
    const next = resolvedTheme === "dark" ? "light" : "dark";
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTheme(next);
      return;
    }
    el.dataset.blink = "";
    window.setTimeout(() => {
      flood(el, () => {
        setTheme(next);
        // next-themes applies the class a moment later; the flood needs it now.
        document.documentElement.classList.toggle("dark", next === "dark");
        document.documentElement.classList.toggle("light", next === "light");
        delete el.dataset.blink;
      });
    }, 140);
  }

  return (
    <button type="button" onClick={toggle} aria-label="Toggle light and dark theme" className="grid size-11 place-items-center rounded-full">
      <span ref={eye} aria-hidden="true" className="eye" />
    </button>
  );
}
