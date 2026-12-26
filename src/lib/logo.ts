/** The Openrefs logo: "openrefs" in drawn letters, the first O holding a footnote star. That O alone is the icon. */
export const LOGO_VIEWBOX = "0 -36 788 172";
export const LOGO_RATIO = 4.58;
/** One entry per letter: how far right it sits, and its outline (fill rule: evenodd). */
export const LOGO_LETTERS: [x: number, d: string][] = [
  [0, "M50 0a50 50 0 1 1 0 100a50 50 0 1 1 0-100zM42.5 17L57.5 17L57.5 41.68L80.97 34.05L85.6 48.32L62.14 55.94L76.64 75.91L64.5 84.72L50 64.76L35.5 84.72L23.36 75.91L37.86 55.94L14.4 48.32L19.03 34.05L42.5 41.68z"],
  [106, "M0 136V50a50 50 0 1 1 50 50H42V136zM50 24a7 7 0 0 0-7 7V69a7 7 0 0 0 14 0V31a7 7 0 0 0-7-7z"],
  [212, "M99.36 58H40a6 6 0 0 0 0 12H95.83A50 50 0 1 1 99.36 58zM34 29a6 6 0 0 0 0 12H66a6 6 0 0 0 0-12z"],
  [318, "M0 100V50a50 50 0 0 1 100 0V100H57V47a7 7 0 0 0-14 0V100z"],
  [424, "M0 100V50A50 50 0 0 1 50 0H68V40H58a16 16 0 0 0-16 16V100z"],
  [498, "M99.36 58H40a6 6 0 0 0 0 12H95.83A50 50 0 1 1 99.36 58zM34 29a6 6 0 0 0 0 12H66a6 6 0 0 0 0-12z"],
  [604, "M12 100V42H0V8H12.36A50 50 0 0 1 62-36H78V-4H66a12 12 0 0 0-12 12H78V42H54V100z"],
  [688, "M95.38 29H40a6 6 0 0 0 0 12H99.18A50 50 0 0 1 4.62 71H60a6 6 0 0 0 0-12H.82A50 50 0 0 1 95.38 29z"],
];

/** The logo as a data address, for pictures drawn on the server. */
export function logoDataUri(color: string) {
  const paths = LOGO_LETTERS.map(([x, d]) => `<path transform="translate(${x} 0)" fill-rule="evenodd" d="${d}"/>`).join("");
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}" fill="${color}">${paths}</svg>`)}`;
}
