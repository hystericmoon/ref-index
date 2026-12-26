"use client";

import { useState } from "react";
import { lastTile } from "@/lib/tile-origin";

/** The picture from the shape that was pressed. It is already downloaded, so the panel is never empty. */
export function PressedPicture() {
  const [src] = useState(() => (typeof window === "undefined" ? null : (lastTile()?.image ?? null)));
  return (
    <span suppressHydrationWarning className="block aspect-[16/10] overflow-hidden rounded-md bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="size-full object-cover object-top" />}
    </span>
  );
}
