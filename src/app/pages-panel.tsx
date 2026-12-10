"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Orb } from "@/components/effects";
import { SelectDropdown } from "@/components/filter-dropdown";
import type { ShowcasePage } from "@/lib/db/showcase";
import { PAGE_PATTERNS, PAGE_TYPES, pageTypeLabel } from "@/lib/page-types";

export type PagesResult = { items: ShowcasePage[]; total: number };

/** Same card widths as the home grid: the full screen width on phones, at most ~420px in the grid. */
const CARD_SIZES = "(max-width: 600px) calc(100vw - 2rem), 420px";

const CHIP =
  "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9";
const SUB_CHIP =
  "inline-flex min-h-11 items-center rounded-full px-3 text-[13px] font-medium focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-8";

/** "hero-video" reads as "Hero video"; "3d-webgl" keeps its capitals. */
const patternLabel = (p: string) => (p === "3d-webgl" ? "3D WebGL" : p.charAt(0).toUpperCase() + p.slice(1).replace(/-/g, " "));

/**
 * Every tagged page screenshot (pricing, about, case studies...), filtered by page type and design
 * pattern. The filters live in the parent so the address bar can follow them; the pages themselves
 * come from /pages.json, 100 at a time.
 */
export function PagesPanel({
  type,
  pattern,
  onType,
  onPattern,
  counts,
  initial,
}: {
  type: string;
  pattern: string;
  onType: (id: string) => void;
  onPattern: (id: string) => void;
  counts: Record<string, number>;
  /** The server's first batch for exactly these filters, when it has one. */
  initial: PagesResult | null;
}) {
  const [data, setData] = useState<PagesResult | null>(initial);
  const [loading, setLoading] = useState(false);
  const request = useRef(0);
  const skipFirst = useRef(initial !== null);

  async function load(offset: number) {
    const id = ++request.current;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (type) params.set("type", type);
      if (pattern) params.set("pattern", pattern);
      if (offset) params.set("offset", String(offset));
      const res = await fetch(`/pages.json${params.size ? `?${params}` : ""}`);
      if (!res.ok) throw new Error(String(res.status));
      const page = (await res.json()) as PagesResult;
      if (id !== request.current) return;
      setData((prev) => (offset && prev ? { items: [...prev.items, ...page.items], total: page.total } : page));
    } catch {
      // Keep what's shown; the next change retries.
    } finally {
      if (id === request.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (skipFirst.current) {
      skipFirst.current = false;
      return;
    }
    load(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the filters change
  }, [type, pattern]);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <div className="flex flex-col gap-4" aria-busy={loading}>
      {/* Phones: one dropdown per filter. */}
      <div className="flex flex-wrap gap-2 sm:hidden">
        <SelectDropdown
          label="Page type"
          value={type}
          onChange={onType}
          options={[{ id: "", label: "All" }, ...PAGE_TYPES.filter((t) => counts[t.id] || t.id === type).map((t) => ({ id: t.id, label: t.label, hint: String(counts[t.id] ?? 0) }))]}
        />
        <SelectDropdown label="Pattern" value={pattern} onChange={onPattern} options={[{ id: "", label: "All" }, ...PAGE_PATTERNS.map((p) => ({ id: p, label: patternLabel(p) }))]} />
      </div>
      <div role="group" aria-label="Page type" className="hidden flex-wrap gap-2 sm:flex">
        <button type="button" aria-pressed={!type} onClick={() => onType("")} className={`${CHIP} bg-background hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground`}>
          All
        </button>
        {PAGE_TYPES.filter((t) => counts[t.id] || t.id === type).map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={type === t.id}
            onClick={() => onType(type === t.id ? "" : t.id)}
            className={`${CHIP} bg-background hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground`}
          >
            {t.label} <span className="ml-1.5 font-mono text-xs opacity-70">{counts[t.id] ?? 0}</span>
          </button>
        ))}
      </div>
      {/* A sub-filter of the page type above: indented under a rule, smaller, softer chips. */}
      <div role="group" aria-label="Pattern" className="hidden border-l-2 pl-4 sm:flex sm:items-start sm:gap-3">
        <span className="min-w-16 shrink-0 pt-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Pattern</span>
        <div className="flex flex-wrap gap-1.5">
          {PAGE_PATTERNS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={pattern === p}
              onClick={() => onPattern(pattern === p ? "" : p)}
              className={`${SUB_CHIP} bg-muted text-muted-foreground hover:text-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground aria-pressed:ring-1 aria-pressed:ring-accent-foreground/40`}
            >
              {patternLabel(p)}
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="flex min-h-6 flex-wrap items-center gap-x-2 text-sm text-muted-foreground tabular-nums">
        {data && (
          <span>
            <b className="font-semibold text-foreground">{total.toLocaleString("en-US")}</b> {pageTypeLabel(type)?.toLowerCase() ?? "page"} screenshots from curated sites.
          </span>
        )}
        <span>Tags were assigned by looking at the screenshots.</span>
        {loading && (
          <span className="inline-flex items-center gap-1.5">
            <Orb label="Updating results" /> Updating…
          </span>
        )}
      </p>

      {!data ? (
        <ul aria-hidden="true" className="grid gap-x-4 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(17rem,1fr))]">
          {Array.from({ length: 12 }, (_, i) => (
            <li key={i} className="aspect-[16/10] rounded-2xl border bg-muted" />
          ))}
        </ul>
      ) : items.length === 0 && !loading ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">No pages match these filters.</p>
      ) : (
        <ul className="grid gap-x-4 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(17rem,1fr))]">
          {items.map((p) => (
            <li key={p.imageUrl} className="flex min-w-0 flex-col gap-2">
              <Link
                href={`/site/${p.site.id}`}
                prefetch={false}
                scroll={false}
                className="group flex flex-col gap-2 focus-visible:outline-none"
              >
                <span className="block aspect-[16/10] overflow-hidden rounded-2xl border bg-muted group-focus-visible:ring-[3px] group-focus-visible:ring-ring">
                  {/* A 720px copy of the card's top for most screens, the original capture for sharper ones.
                      If the copy isn't uploaded yet (a page tagged since the last sync), the original shows. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.imageUrl}
                    srcSet={p.smallUrl && p.cropUrl ? `${p.smallUrl} 720w, ${p.cropUrl} 1280w` : undefined}
                    sizes={p.smallUrl && p.cropUrl ? CARD_SIZES : undefined}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.srcset) {
                        img.removeAttribute("srcset");
                        img.src = p.imageUrl;
                      }
                    }}
                    alt=""
                    width={1280}
                    height={800}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover object-top"
                  />
                </span>
                <span className="truncate px-1 text-sm font-medium group-hover:underline">
                  {p.site.name}
                  <span className="font-normal text-muted-foreground"> · {pageTypeLabel(p.type) ?? "Page"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data && items.length < total && (
        <button
          type="button"
          disabled={loading}
          onClick={() => load(items.length)}
          className="mx-auto inline-flex min-h-11 items-center gap-2 rounded-full border bg-card px-5 text-sm font-semibold hover:border-ring/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-70"
        >
          {loading ? (
            <>
              <Orb label="Loading more" state="working" /> Loading…
            </>
          ) : (
            `Show more (${(total - items.length).toLocaleString("en-US")} left)`
          )}
        </button>
      )}
    </div>
  );
}
