"use client";

import { useRef } from "react";
import { LOGO_LETTERS, LOGO_VIEWBOX } from "@/lib/logo";

const ROLL_S = 1.7;
/** When the rolling O passes a letter, as seconds into the roll (the inverse of the roll's ease-in-out curve). */
const passes = LOGO_LETTERS.map(([x]) => {
  const p = 1 - Math.max(0, x - 20) / 860;
  return (p < 0.5 ? (p / 8) ** 0.25 : 1 - (2 * (1 - p)) ** 0.25 / 2) * ROLL_S;
});

/** The big logo on the home page. It arrives in CSS alone, so it starts with the first paint, before any script. */
export function ArrivalLogo({ className }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  return (
    <svg
      ref={svg}
      viewBox={LOGO_VIEWBOX}
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
      data-arrival=""
      className={`arrive dark:text-lime ${className ?? ""}`}
      // Letters only answer the pointer once the arrival has finished.
      onPointerEnter={() => performance.now() > 3000 && svg.current?.classList.add("done")}
    >
      {LOGO_LETTERS.map(([x, d], i) => (
        <g key={x} transform={i ? `translate(${x} 0)` : undefined} className={i === 0 ? "is-o" : i === 1 ? "is-p" : undefined} style={i ? ({ "--at": `${passes[i].toFixed(2)}s` } as React.CSSProperties) : undefined}>
          <path d={d} />
        </g>
      ))}
    </svg>
  );
}
