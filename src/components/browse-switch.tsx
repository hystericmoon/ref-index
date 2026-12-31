"use client";

import Link from "next/link";
import { flood } from "@/lib/flood";
import { cn } from "@/lib/utils";

export type BrowseView = "sites" | "pages" | "resources";

const OPTIONS: { id: BrowseView; label: string; href: string }[] = [
  { id: "sites", label: "Sites", href: "/" },
  { id: "pages", label: "Pages", href: "/?show=pages" },
  { id: "resources", label: "Resources", href: "/?show=resources" },
];

/**
 * What you are browsing: whole sites, single pages (pricing, about, case studies), or design resources. Each
 * has its own colour. On the home page they switch in place (onSelect), with the colour flooding the page
 * from the pressed button; elsewhere they are links.
 */
export function BrowseSwitch({ current, onSelect }: { current: BrowseView; onSelect?: (view: BrowseView) => void }) {
  return (
    <nav aria-label="Browse" className="flex flex-wrap gap-2">
      {OPTIONS.map(({ id, label, href }) => {
        const active = id === current;
        const cls = cn(
          "inline-flex min-h-12 items-center rounded-full px-5 text-base font-bold whitespace-nowrap transition-[background-color,color,scale] duration-200 active:scale-95 sm:min-h-14 sm:px-7 sm:text-lg",
          active ? "bg-foreground text-background" : "inset-ring-3 inset-ring-foreground hover:bg-foreground hover:text-background",
        );
        if (onSelect) {
          return (
            <button key={id} type="button" aria-pressed={active} onClick={(e) => !active && flood(e.currentTarget, () => onSelect(id))} className={cls}>
              {label}
            </button>
          );
        }
        return (
          <Link key={id} href={href} aria-current={active ? "page" : undefined} className={cls}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
