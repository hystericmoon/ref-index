"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export type BrowseView = "sites" | "pages" | "tools";

const OPTIONS: { id: BrowseView; label: string; href: string }[] = [
  { id: "sites", label: "Sites", href: "/" },
  { id: "pages", label: "Pages", href: "/?show=pages" },
  { id: "tools", label: "UI libraries", href: "/?kind=tools" },
];

const ITEM =
  "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9";

/**
 * What you are browsing: whole sites, single pages (pricing, about, case studies), or UI libraries.
 * It sits first on the home page and on /pages, so the three always read as tabs. On the home page
 * all three switch in place (onSelect); without it they are plain links.
 */
export function BrowseSwitch({ current, onSelect }: { current: BrowseView; onSelect?: (view: BrowseView) => void }) {
  return (
    <nav aria-label="Browse" className="inline-flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-full bg-muted p-1">
      {OPTIONS.map((o) => {
        const active = o.id === current;
        const cls = cn(ITEM, active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground");
        if (onSelect) {
          return (
            <button key={o.id} type="button" aria-pressed={active} onClick={() => onSelect(o.id)} className={cls}>
              {o.label}
            </button>
          );
        }
        return (
          <Link key={o.id} href={o.href} aria-current={active ? "page" : undefined} className={cls}>
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
