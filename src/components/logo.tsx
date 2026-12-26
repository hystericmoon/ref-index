import { LOGO_LETTERS, LOGO_VIEWBOX } from "@/lib/logo";

/** The logo in the current text colour. Decorative: name the link or heading around it. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} fill="currentColor" fillRule="evenodd" aria-hidden="true" className={className}>
      {LOGO_LETTERS.map(([x, d]) => (
        <path key={x} transform={`translate(${x} 0)`} d={d} />
      ))}
    </svg>
  );
}
