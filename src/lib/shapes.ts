// Which form and colour each item on the wall gets. Fixed by position, so the server and the browser agree.

const MIX = ["disc", "arch", "p", "leaf", "disc", "corner", "bowl", "disc", "block", "arch", "leaf", "p"];
const BLOCKS = ["block", "disc", "block", "corner", "disc", "block", "leaf", "block", "disc", "block", "bowl"];

export type Ground = "sites" | "pages" | "tools";

/** Attributes for a `.shape` element. A mostly dark picture gets a light shape, so its slit stays visible. */
export function shapeProps(i: number, { ground = "sites", dark = false }: { ground?: Ground; dark?: boolean } = {}) {
  const list = ground === "tools" ? BLOCKS : MIX;
  const tone = dark ? ["a", "b", "c"][i % 3] : i % 7 === 3 ? "b" : i % 11 === 5 ? "c" : undefined;
  return {
    "data-shape": ground === "pages" ? "arch" : list[i % list.length],
    "data-tone": tone,
    "data-flat": ground !== "pages" && i % 3 === 1 ? "" : undefined,
  };
}
