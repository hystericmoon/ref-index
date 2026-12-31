"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Chip, LogoLoader, Spinner, Watchers } from "@/components/motion";
import { useWall, WallFill } from "@/components/wall";
import { SelectDropdown } from "@/components/filter-dropdown";
import type { ShowcasePage } from "@/lib/db/showcase";
import { shapeProps } from "@/lib/shapes";
import { rememberTile } from "@/lib/tile-origin";
import { ViewToggle } from "./view-toggle";
import { PAGE_PATTERNS, PAGE_TYPES, pageTypeLabel } from "@/lib/page-types";

export type PagesResult = { items: ShowcasePage[]; total: number };

/** Same card widths as the home grid: the full screen width on phones, at most ~420px in the grid. */
const CARD_SIZES = "(max-width: 600px) calc(100vw - 2rem), 420px";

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
  plain,
  onPlain,
  initial,
}: {
  type: string;
  pattern: string;
  onType: (id: string) => void;
  onPattern: (id: string) => void;
  counts: Record<string, number>;
  plain: boolean;
  onPlain: (plain: boolean) => void;
  /** The server's first batch for exactly these filters, when it has one. */
  initial: PagesResult | null;
}) {
  const [data, setData] = useState<PagesResult | null>(initial);
  const [loading, setLoading] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const request = useRef(0);
  const skipFirst = useRef(initial !== null);

  async function load(offset: number) {
    const id = ++request.current;
    setLoading(true);
    if (!offset) setReplacing(true);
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
      if (id === request.current) {
        setLoading(false);
        setReplacing(false);
      }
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
  const gridRef = useRef<HTMLUListElement>(null);
  const total = data?.total ?? 0;
  useWall(gridRef, `${plain}:${items.length}:${items[0]?.imageUrl}`, { rest: type || pattern ? 0.4 : 0.14, shut: replacing, on: items.length > 0 });

  return (
    <div className="flex flex-col gap-4" aria-busy={loading}>
      {/* Phones: one dropdown per filter. */}
      <div className="flex flex-wrap gap-2 sm:hidden">
        <ViewToggle plain={plain} onChange={onPlain} />
        <SelectDropdown
          label="Page type"
          value={type}
          onChange={onType}
          options={[{ id: "", label: "All" }, ...PAGE_TYPES.filter((t) => counts[t.id] || t.id === type).map((t) => ({ id: t.id, label: t.label, hint: String(counts[t.id] ?? 0) }))]}
        />
        <SelectDropdown label="Pattern" value={pattern} onChange={onPattern} options={[{ id: "", label: "All" }, ...PAGE_PATTERNS.map((p) => ({ id: p, label: patternLabel(p) }))]} />
      </div>
      <div role="group" aria-label="Page type" className="hidden flex-wrap gap-1.5 sm:flex">
        <Chip on={!type} onClick={() => onType("")}>
          All
        </Chip>
        {PAGE_TYPES.filter((t) => counts[t.id] || t.id === type).map((t) => (
          <Chip key={t.id} on={type === t.id} onClick={() => onType(type === t.id ? "" : t.id)}>
            {t.label} <span className="ml-1.5 text-sm opacity-75">{counts[t.id] ?? 0}</span>
          </Chip>
        ))}
      </div>
      {/* A second question about the same pages, so its chips are lighter. */}
      <div role="group" aria-label="Pattern" className="hidden items-start gap-3 sm:flex">
        <span className="shrink-0 pt-2.5 font-bold">With</span>
        <div className="flex flex-wrap gap-1.5">
          {PAGE_PATTERNS.map((p) => (
            <Chip key={p} on={pattern === p} onClick={() => onPattern(pattern === p ? "" : p)} className="bg-muted text-foreground">
              {patternLabel(p)}
            </Chip>
          ))}
        </div>
        <span className="ml-auto">
          <ViewToggle plain={plain} onChange={onPlain} />
        </span>
      </div>

      <p aria-live="polite" className="flex min-h-6 flex-wrap items-center gap-x-2 text-base tabular-nums">
        {data && (
          <span>
            <b className="font-bold">{total.toLocaleString("en-US")}</b> {pageTypeLabel(type)?.toLowerCase() ?? "page"} screenshots from curated sites.
          </span>
        )}
        <span>Tags were assigned by looking at the screenshots.</span>
        {loading && (
          <span className="inline-flex items-center gap-1.5">
            <Spinner label="Updating results" /> Updating…
          </span>
        )}
      </p>

      {!data ? (
        <ul aria-hidden="true" className="wall">
          {Array.from({ length: 15 }, (_, i) => (
            <li key={i} className="shape" {...shapeProps(i, { ground: "pages" })}>
              <span className="shape-face" />
            </li>
          ))}
        </ul>
      ) : items.length === 0 && !loading ? (
        <Watchers>
          <p className="shout text-3xl sm:text-5xl">Nothing here but us</p>
          <p className="text-lg">No pages match these filters.</p>
        </Watchers>
      ) : (
        <ul ref={gridRef} className={plain ? "grid gap-x-3 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(17rem,1fr))]" : "wall"}>
          {items.map((p, i) => {
            const label = `${p.site.name}, ${pageTypeLabel(p.type)?.toLowerCase() ?? "page"}`;
            const picture = (
              // A 720px copy of the card's top for most screens, the original capture for sharper ones.
              // If the copy isn't uploaded yet (a page tagged since the last sync), the original shows.
              // eslint-disable-next-line @next/next/no-img-element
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
                className={plain ? "size-full object-cover object-top" : undefined}
              />
            );
            const link = { href: `/site/${p.site.id}`, prefetch: false, scroll: false, onClick: (e: React.MouseEvent<HTMLElement>) => rememberTile(e.currentTarget) };
            return plain ? (
              <li key={p.imageUrl} className="min-w-0">
                <Link {...link} className="group flex flex-col gap-2">
                  <span className="block aspect-[16/10] overflow-hidden rounded-lg bg-card">{picture}</span>
                  <span className="truncate px-1 font-bold group-hover:underline">{label}</span>
                </Link>
              </li>
            ) : (
              <li key={p.imageUrl} className="shape" {...shapeProps(i, { ground: "pages" })}>
                <Link {...link} aria-label={label} className="shape-face">
                  <span className="shape-slit">{picture}</span>
                  <span aria-hidden="true" className="shape-tag">
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
          {!plain && <WallFill />}
        </ul>
      )}

      {data && items.length < total && (
        <button
          type="button"
          disabled={loading}
          onClick={() => load(items.length)}
          className="slit mx-auto mt-4 inline-flex min-h-16 min-w-64 items-center justify-center rounded-full bg-primary px-8 text-lg font-bold text-primary-foreground"
        >
          {loading ? (
            <LogoLoader label="Loading more" className="h-7" />
          ) : (
            `Show more (${(total - items.length).toLocaleString("en-US")} left)`
          )}
        </button>
      )}
    </div>
  );
}
