"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ResourceCard } from "@/components/resource-card";
import type { Resource } from "@/lib/resources";
import { cn } from "@/lib/utils";

type Group = { id: string; label: string; items: Resource[] };

/**
 * A category's entries under their group headings, with jump links and a "Free only" toggle kept in the
 * address (?free=1). The static HTML carries the full list; the filter applies in the browser.
 */
export function ResourceGroups({ groups }: { groups: Group[] }) {
  return (
    <Suspense fallback={<List groups={groups} freeOnly={false} />}>
      <FromUrl groups={groups} />
    </Suspense>
  );
}

function FromUrl({ groups }: { groups: Group[] }) {
  return <List groups={groups} freeOnly={useSearchParams().get("free") === "1"} />;
}

function toggleFree(on: boolean) {
  const url = new URL(window.location.href);
  if (on) url.searchParams.set("free", "1");
  else url.searchParams.delete("free");
  window.history.replaceState(null, "", url);
}

function List({ groups, freeOnly }: { groups: Group[]; freeOnly: boolean }) {
  const shown = groups.map((g) => ({ ...g, items: freeOnly ? g.items.filter((r) => r.free) : g.items })).filter((g) => g.items.length);
  const count = shown.reduce((n, g) => n + g.items.length, 0);
  // Pages without anything marked free (the galleries) have nothing to filter.
  const hasFree = groups.some((g) => g.items.some((r) => r.free));
  const noun = `${freeOnly ? "free " : ""}${count === 1 ? "site" : "sites"}`;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        {shown.length > 1 && (
          <nav aria-label="Groups on this page">
            <ul className="flex flex-wrap gap-1.5">
              {shown.map((g) => (
                <li key={g.id}>
                  <a href={`#${g.id}`} className="inline-flex min-h-11 items-center rounded-full bg-card px-4 text-[15px] font-medium text-card-foreground transition-colors duration-200 hover:bg-foreground hover:text-background motion-reduce:transition-none">
                    {g.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {hasFree && <button
            type="button"
            aria-pressed={freeOnly}
            onClick={() => toggleFree(!freeOnly)}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full px-5 font-bold transition-colors duration-200 motion-reduce:transition-none",
              freeOnly ? "bg-foreground text-background" : "inset-ring-3 inset-ring-foreground hover:bg-foreground hover:text-background",
            )}
          >
            Free only
          </button>}
          <p aria-live="polite" className="font-medium">
            {count} {noun}
          </p>
        </div>
      </div>
      {shown.map((g) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-heading`} className="flex scroll-mt-4 flex-col gap-4">
          <h2 id={`${g.id}-heading`} className="shout text-3xl sm:text-5xl">
            {g.label}
          </h2>
          <ul className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {g.items.map((r) => (
              <li key={r.url} className="min-w-0">
                <ResourceCard resource={r} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
