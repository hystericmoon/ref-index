"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { MouseEvent } from "react";

/** "All sites": steps back when you came from the directory, so its filters and scroll position come back too. */
export function BackLink() {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    let fromDirectory = false;
    try {
      const ref = new URL(document.referrer);
      fromDirectory = ref.origin === window.location.origin && ref.pathname === "/";
    } catch {}
    if (fromDirectory && window.history.length > 1) {
      e.preventDefault();
      window.history.back();
    }
  }
  return (
    <Link
      href="/"
      onClick={onClick}
      className="inline-flex min-h-11 w-fit items-center group gap-2 px-3 text-base font-bold"
    >
      <ArrowLeft className="size-5 transition-transform duration-300 ease-snap group-hover:-translate-x-1.5 motion-reduce:transition-none" strokeWidth={3} aria-hidden="true" /> All sites
    </Link>
  );
}
