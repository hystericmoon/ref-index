"use client";

import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { amEditor } from "@/app/curate/actions";
import { mightBeSignedIn } from "@/components/header-account";
import { BrowseSwitch } from "@/components/browse-switch";
import { MultiDropdown, SelectDropdown } from "@/components/filter-dropdown";
import { Beam, LiquidSwitch, Orb } from "@/components/effects";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CATEGORIES } from "@/lib/categories";
import type { CategoryCounts, ShowcaseEntry, ShowcaseKind, ShowcaseView as Curation, StyleCounts } from "@/lib/db/showcase";
import { STYLE_GROUPS, STYLES } from "@/lib/styles";
import { PagesPanel, type PagesResult } from "./pages-panel";

// Curation controls only load for editors, so visitors don't download them.
const EditorTools = dynamic(() => import("@/app/curate/editor-tools").then((m) => m.EditorTools));

/** How wide a card's picture shows: one column fills the screen on phones; in the grid a card is at most ~420px. */
const CARD_SIZES = "(max-width: 600px) calc(100vw - 2rem), 420px";

const PLATFORM_LABEL: Record<string, string> = { web: "Web", "3d": "3D", ios: "iOS", android: "Android", mobile: "App" };

type Filters = { kind: ShowcaseKind; view: Curation; q: string; category: string; styles: string[] };

/** Which list the page shows: whole sites (or UI libraries), or single pages. */
export type Section = "sites" | "pages";

/** The Pages list's filters from the address, and the server's first batch for them (only when the address asks for Pages). */
export type PagesStart = { type: string; pattern: string; data: PagesResult | null };

/** Everything the directory shows besides the cards, for one kind of entry. */
type KindCounts = { viewCounts: Record<Curation, number>; categoryCounts: CategoryCounts; styleCounts: StyleCounts };


function hostOf(url: string | null) {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Keep the filters in the URL so a link, a reload or the Back button reproduces what you see. */
function useUrlState({ kind, view, q, category, styles, section, pType, pPattern }: Filters & { section: Section; pType: string; pPattern: string }) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const set = (k: string, v: string) => (v ? params.set(k, v) : params.delete(k));
    if (section === "pages") {
      set("show", "pages");
      set("type", pType);
      set("pattern", pPattern);
      for (const k of ["kind", "view", "q", "category", "style", "gallery", "offset"]) params.delete(k);
    } else {
      for (const k of ["show", "type", "pattern"]) params.delete(k);
      set("kind", kind === "website" ? "" : kind);
      set("view", kind === "tools" || view === "top" ? "" : view);
      set("q", q.trim());
      set("category", category);
      set("style", styles.join(","));
      // Old links may still carry the gallery filter, which no longer exists.
      params.delete("gallery");
    }
    const search = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${search ? `?${search}` : ""}`);
  }, [kind, view, q, category, styles, section, pType, pPattern]);
}

function SearchField({
  id,
  label,
  value,
  onChange,
  placeholder,
  busy = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  busy?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Beam size="line" colorVariant="forest" active={focused || busy} strength={0.9}>
    <div className="flex items-center gap-2 rounded-full border bg-card px-4 shadow-sm transition-colors focus-within:border-ring/60">
      <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        className="h-12 min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:text-muted-foreground sm:text-lg [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            document.getElementById(id)?.focus();
          }}
          className="min-h-11 rounded-full px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Clear
        </button>
      )}
    </div>
    </Beam>
  );
}

type ShowcasePage = { items: ShowcaseEntry[]; total: number };

function showcaseUrl(kind: ShowcaseKind, view: Curation, q: string, category: string, styles: string[], offset: number) {
  const params = new URLSearchParams();
  if (kind !== "website") params.set("kind", kind);
  if (view !== "top") params.set("view", view);
  if (q.trim()) params.set("q", q.trim());
  if (category) params.set("category", category);
  if (styles.length) params.set("style", styles.join(","));
  if (offset) params.set("offset", String(offset));
  return `/showcase.json${params.size ? `?${params}` : ""}`;
}

const CHIP =
  "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border bg-card px-3.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:min-h-9";

/** One scrolling row of category chips: what kind of site, then what field. Empty categories are left out; counts live in the tooltip. */
function CategoryChips({ value, onChange, counts }: { value: string; onChange: (id: string) => void; counts: Record<string, number> }) {
  const chip = (id: string, label: string, n?: number) => (
    <button
      key={id || "all"}
      type="button"
      aria-pressed={value === id}
      title={n === undefined ? undefined : `${n.toLocaleString("en-US")} sites`}
      onClick={() => onChange(value === id ? "" : id)}
      className={CHIP}
    >
      {label}
    </button>
  );
  const shown = CATEGORIES.filter((c) => counts[c.id] || c.id === value);
  const { ref, edges, scroll } = useScrollEdges(shown.length);
  // Fade only the sides that have more chips past them.
  const fade = `linear-gradient(90deg, ${edges.left ? "transparent, #000 2.5rem" : "#000"}, ${edges.right ? "#000 calc(100% - 2.5rem), transparent" : "#000"})`;
  return (
    <div className="relative order-last -mx-1 hidden min-w-0 basis-full sm:block lg:order-none lg:basis-0 lg:flex-1">
      <div
        ref={ref}
        role="group"
        aria-label="Category"
        style={{ maskImage: fade, WebkitMaskImage: fade }}
        className="flex gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none]"
      >
        {chip("", "All categories")}
        {shown.filter((c) => c.group === "type").map((c) => chip(c.id, c.label, counts[c.id] ?? 0))}
        <span aria-hidden="true" className="mx-1 w-px shrink-0 self-stretch bg-border" />
        {shown.filter((c) => c.group === "industry").map((c) => chip(c.id, c.label, counts[c.id] ?? 0))}
      </div>
      {edges.left && <ScrollArrow side="left" onClick={() => scroll(-1)} />}
      {edges.right && <ScrollArrow side="right" onClick={() => scroll(1)} />}
    </div>
  );
}

/** Whether a sideways scroller has more content past its left and right edges, and a way to page it. */
function useScrollEdges(contentKey: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const left = el.scrollLeft > 4;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
      setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [contentKey]);
  const scroll = useCallback((dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  }, []);
  return { ref, edges, scroll };
}

/** Mouse helper for the category row. Keyboard users tab through the chips, which scroll into view on their own. */
function ScrollArrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={`Scroll categories ${side}`}
      onClick={onClick}
      className={`absolute top-1/2 ${side === "left" ? "left-0" : "right-0"} inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground`}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}

/** Style, layout and colour tags that have sites (or are on), grouped. Several can be on at once (any pick within a group, every group used). */
function styleGroups(value: string[], counts: Record<string, number>) {
  return STYLE_GROUPS.map((g) => ({ ...g, tags: STYLES.filter((t) => t.group === g.id && (counts[t.id] || value.includes(t.id))) })).filter((g) => g.tags.length);
}

/** The Filters button and its side panel (full width on phones). Hidden until tags exist. */
function FiltersMenu({ value, onChange, counts, matches, noun }: { value: string[]; onChange: (ids: string[]) => void; counts: Record<string, number>; matches: number; noun: string }) {
  const groups = styleGroups(value, counts);
  if (!groups.length) return null;
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border bg-card px-4 text-sm font-semibold transition-colors lg:ml-0 hover:border-ring/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9"
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filters
          {value.length > 0 && (
            <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 font-mono text-[11px] font-semibold text-primary-foreground">
              {value.length}
              <span className="sr-only"> active</span>
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Pick up to four. A site needs one of your picks in each group you use.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 pb-6">
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`filter-${g.id}`}>
              <h3 id={`filter-${g.id}`} className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {g.label}
              </h3>
              <div role="group" aria-labelledby={`filter-${g.id}`} className="flex flex-wrap gap-1.5">
                {g.tags.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={value.includes(t.id)}
                    title={`${(counts[t.id] ?? 0).toLocaleString("en-US")} sites`}
                    onClick={() => onChange(value.includes(t.id) ? value.filter((v) => v !== t.id) : [...value, t.id].slice(-4))}
                    className={CHIP}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
        <SheetFooter className="flex-row items-center justify-between border-t">
          <button
            type="button"
            disabled={!value.length}
            onClick={() => onChange([])}
            className="min-h-11 rounded-full px-4 text-sm font-semibold hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
          >
            Clear all
          </button>
          <SheetClose asChild>
            <button
              type="button"
              className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
            >
              Show {matches.toLocaleString("en-US")} {noun}
            </button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/** Removable chips for the filters that are on, under the toolbar. */
function ActiveFilters({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  if (!value.length) return null;
  return (
    <ul aria-label="Active filters" className="flex flex-wrap gap-1.5">
      {value.map((id) => {
        const label = STYLES.find((t) => t.id === id)?.label ?? id;
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onChange(value.filter((v) => v !== id))}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent pr-2.5 pl-3.5 text-sm font-medium text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-8"
            >
              {label}
              <X className="size-3.5" aria-hidden="true" />
              <span className="sr-only"> (remove filter)</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Memoized: typing in search or switching filters re-renders the controls, not 60 cards. */
const ShowcaseCard = memo(function ShowcaseCard({
  entry: e,
  editor,
  onHidden,
  first,
  lead,
}: {
  entry: ShowcaseEntry;
  editor: boolean;
  onHidden: (id: string) => void;
  /** In the first row on a wide screen: loaded right away instead of when scrolled near. */
  first: boolean;
  /**
   * The very first card: its picture is the page's largest paint on phones (one column), so only
   * it gets high priority; the rest of the row would compete with it on a slow connection.
   */
  lead: boolean;
}) {
  const href = e.url ?? e.sourceUrl ?? undefined;
  const router = useRouter();
  const site = `/site/${e.id}`;
  // Panels load on intent (hover, focus, touch) rather than for all 60 cards on screen at once. Hover and touch
  // wait a moment: cards sliding under a resting mouse while scrolling, or a swipe that starts on a card, fired
  // about 40 prefetches per scroll and made slow phones drop frames (measured 2026-12-03).
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const prefetch = () => router.prefetch(site);
  const prefetchSoon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(prefetch, 150);
  };
  const cancelPrefetch = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);
  const picture = (
    // The picture opens the site's detail panel over the list; the name below goes straight to the live site.
    <Link
      href={site}
      prefetch={false}
      onPointerEnter={prefetchSoon}
      onPointerLeave={cancelPrefetch}
      onTouchStart={prefetchSoon}
      onTouchMove={cancelPrefetch}
      onFocus={prefetch}
      scroll={false}
      aria-label={`${e.name}: full page and inner pages${e.thumbIsShareImage ? " (picture is the site's share image)" : ""}`}
      className="group relative block aspect-[16/10] overflow-hidden rounded-2xl border bg-muted focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
    >
      {e.thumbUrl ? (
        // A plain img: next/image doesn't take a hand-written srcSet. Cards are ~290-420 CSS px wide
        // (full width under 600px), so most screens get the 720px copy and only 2x+ screens the 1280px one.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={e.thumbUrl}
          srcSet={e.thumbSmallUrl ? `${e.thumbSmallUrl} 720w, ${e.thumbUrl} 1280w` : undefined}
          sizes={e.thumbSmallUrl ? CARD_SIZES : undefined}
          alt=""
          width={1280}
          height={800}
          loading={first ? "eager" : "lazy"}
          fetchPriority={lead ? "high" : "auto"}
          decoding="async"
          className="size-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      ) : (
        <span className="dot-grid flex size-full items-center justify-center p-6 text-center text-xl font-semibold tracking-tight text-balance break-words text-muted-foreground">
          {e.name}
        </span>
      )}
      {e.thumbUrl && e.thumbIsShareImage ? (
        // The site blocks capture scripts, so this is the picture it publishes for link previews.
        <span aria-hidden className="absolute bottom-2 left-2 rounded-full border bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground">
          Share image
        </span>
      ) : null}
    </Link>
  );
  return (
    <li className="flex min-w-0 flex-col gap-2.5">
      {picture}
      <div className="flex flex-col gap-1 px-1">
        <div className="flex items-center justify-between gap-3">
          <a
            href={href}
            target="_blank"
            rel="noopener"
            // One tab stop per card: the picture link above is it, and its panel links to the live site.
            // Pointer and screen-reader users still reach this link directly.
            tabIndex={-1}
            className="flex min-h-11 min-w-11 items-center font-semibold tracking-tight break-words hover:underline focus-visible:underline sm:min-h-0 sm:min-w-0"
          >
            {e.name}
            <span className="sr-only"> (opens in new tab)</span>
          </a>
          <span className="shrink-0 font-mono text-xs tracking-wider text-muted-foreground uppercase sm:text-[11px]">
            {PLATFORM_LABEL[e.platform] ?? e.platform}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground sm:text-xs">
          {e.staffPick && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 font-medium text-accent-foreground">
              <Sparkles className="size-3" aria-hidden="true" /> Staff pick
            </span>
          )}
          <span className="font-mono">{e.url ? hostOf(e.url) : "No live address"}</span>
        </div>
        {editor && <EditorTools item={e} onHidden={() => onHidden(e.id)} />}
      </div>
    </li>
  );
});

const CARD_LINK = "li > a[href^='/site/']";

/**
 * Roving tab stop for the card grid: Tab enters on one card and leaves the grid in the next press;
 * arrow keys, Home and End move between cards. Done on the DOM so the memoized cards don't re-render.
 */
function useRovingGrid(grid: React.RefObject<HTMLUListElement | null>, items: unknown) {
  useEffect(() => {
    const links = Array.from(grid.current?.querySelectorAll<HTMLAnchorElement>(CARD_LINK) ?? []);
    const current = links.find((l) => l.tabIndex === 0) ?? links[0];
    for (const l of links) l.tabIndex = l === current ? 0 : -1;
  }, [grid, items]);

  const onFocus = useCallback((e: React.FocusEvent<HTMLUListElement>) => {
    const target = e.target as HTMLElement;
    if (!target.matches(CARD_LINK)) return;
    for (const l of e.currentTarget.querySelectorAll<HTMLElement>(CARD_LINK)) l.tabIndex = l === target ? 0 : -1;
  }, []);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLUListElement>) => {
    const target = e.target as HTMLElement;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !target.matches(CARD_LINK)) return;
    const links = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(CARD_LINK));
    const at = links.indexOf(target);
    const columns = Math.max(1, links.filter((l) => l.closest("li")!.offsetTop === links[0].closest("li")!.offsetTop).length);
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[e.key];
    let next: number | undefined;
    if (step !== undefined) next = Math.min(Math.max(at + step, 0), links.length - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = links.length - 1;
    if (next === undefined) return;
    e.preventDefault();
    links[next].focus();
  }, []);

  return { onFocus, onKeyDown };
}

const CURATION_LABEL: Record<Curation, string> = { top: "Top picks", all: "Everything" };
const CURATION_NOTE: Record<Curation, string> = {
  top: "Staff picks and the sites design curators pick most.",
  all: "Every live site and app in the collection.",
};

function ShowcaseView({
  initial,
  allCounts,
  initialFilters,
  initialTotal,
  initialSection,
  pagesStart,
  pageTypeCounts,
}: {
  initial: ShowcaseEntry[];
  allCounts: Record<ShowcaseKind, KindCounts>;
  initialFilters: Filters;
  initialTotal: number;
  initialSection: Section;
  pagesStart: PagesStart;
  pageTypeCounts: Record<string, number>;
}) {
  const [section, setSection] = useState<Section>(initialSection);
  const [pType, setPType] = useState(pagesStart.type);
  const [pPattern, setPPattern] = useState(pagesStart.pattern);
  // Filtering and paging run in the database; the page ships the first 24 matches for the URL's filters.
  const [kind, setKind] = useState<ShowcaseKind>(initialFilters.kind);
  // Tools have no staff picks yet, so that menu always lists everything.
  const [pickedCuration, setCuration] = useState<Curation>(initialFilters.view);
  const curation: Curation = kind === "tools" ? "all" : pickedCuration;
  const { viewCounts: counts, categoryCounts, styleCounts } = allCounts[kind];
  const total = counts[curation];
  const noun = kind === "tools" ? "UI libraries and tools" : "sites and apps";
  const [entries, setEntries] = useState(initial);
  const [matchTotal, setMatchTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState(initialFilters.q);
  const [category, setCategory] = useState(initialFilters.category);
  const [styles, setStyles] = useState(initialFilters.styles);
  useUrlState({ kind, view: curation, q, category, styles, section, pType, pPattern });
  const switchKind = (next: ShowcaseKind) => {
    // Categories and style tags differ between the two menus, so they start clean.
    setCategory("");
    setStyles([]);
    setKind(next);
  };
  const firstRender = useRef(true);
  const lastQ = useRef(initialFilters.q);
  const request = useRef(0);
  // Editors get curation tools on each card; everyone else sees the plain page.
  const [editor, setEditor] = useState(false);
  useEffect(() => {
    // Signed-out visitors (most of them) skip the round trip to the server.
    if (mightBeSignedIn()) amEditor().then(setEditor, () => {});
  }, []);
  const onHidden = useCallback((id: string) => {
    setEntries((prev) => prev.filter((x) => x.id !== id));
    setMatchTotal((n) => n - 1);
  }, []);

  async function load(offset: number) {
    const id = ++request.current;
    setLoading(true);
    try {
      const res = await fetch(showcaseUrl(kind, curation, q, category, styles, offset));
      if (!res.ok) throw new Error(String(res.status));
      const page = (await res.json()) as ShowcasePage;
      if (id !== request.current) return;
      setEntries((prev) => (offset ? [...prev, ...page.items] : page.items));
      setMatchTotal(page.total);
    } catch {
      // Keep what's shown; the next change retries.
    } finally {
      if (id === request.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // Typing waits a moment so each keystroke doesn't fire a request; chips and switches load at once.
    const typed = lastQ.current !== q;
    lastQ.current = q;
    const timer = window.setTimeout(() => load(0), typed ? 250 : 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the filters change
  }, [kind, curation, q, category, styles]);

  const list = entries;
  const gridRef = useRef<HTMLUListElement>(null);
  const roving = useRovingGrid(gridRef, list);

  // The next batch loads by itself when the "Show more" button comes within about a screen of view.
  const moreRef = useRef<HTMLButtonElement>(null);
  const hasMore = list.length < matchTotal;
  useEffect(() => {
    const el = moreRef.current;
    if (!el || !hasMore || loading) return;
    const io = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && load(list.length), { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-arm after each batch
  }, [hasMore, loading, list.length]);

  const browse = section === "pages" ? "pages" : kind === "tools" ? "tools" : "sites";
  const onBrowse = (v: "sites" | "pages" | "tools") => {
    if (v === "pages") {
      setSection("pages");
      return;
    }
    setSection("sites");
    const next: ShowcaseKind = v === "tools" ? "tools" : "website";
    if (next !== kind) switchKind(next);
  };
  if (section === "pages") {
    return (
      <div className="flex flex-col gap-4">
        <BrowseSwitch current={browse} onSelect={onBrowse} />
        <PagesPanel
          type={pType}
          pattern={pPattern}
          onType={setPType}
          onPattern={setPPattern}
          counts={pageTypeCounts}
          // The server's batch only fits the address it was built for.
          initial={pagesStart.data && pType === pagesStart.type && pPattern === pagesStart.pattern ? pagesStart.data : null}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4" aria-busy={loading}>
      <BrowseSwitch current={browse} onSelect={onBrowse} />
      <SearchField id="showcase-q" label={kind === "tools" ? "Search UI libraries and tools" : "Search showcase"} value={q} onChange={setQ} placeholder={kind === "tools" ? "Search libraries or tools…" : "Search names, colors, pictures…"} busy={loading} />
      {/* One toolbar that stays in view while the grid scrolls. On phones it is a single row that scrolls sideways. */}
      <div className="sticky top-0 z-30 -mx-4 flex flex-col gap-2 bg-background/95 px-4 py-2 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 lg:flex-nowrap [&::-webkit-scrollbar]:hidden">
          {kind === "website" && (
            <LiquidSwitch
              label="Collection"
              value={pickedCuration}
              onChange={setCuration}
              className="shrink-0 flex-nowrap"
              options={(["top", "all"] as const).map((c) => ({
                value: c,
                label: (
                  <>
                    {CURATION_LABEL[c]} <span className="ml-1 hidden font-mono text-xs text-muted-foreground sm:inline">{counts[c].toLocaleString("en-US")}</span>
                  </>
                ),
              }))}
            />
          )}
          <CategoryChips
            value={category}
            onChange={setCategory}
            counts={Object.fromEntries(Object.entries(categoryCounts).map(([id, n]) => [id, n[curation]]))}
          />
          <div className="ml-auto hidden sm:block lg:ml-0">
            <FiltersMenu
              value={styles}
              onChange={setStyles}
              counts={Object.fromEntries(Object.entries(styleCounts).map(([id, n]) => [id, n[curation]]))}
              matches={matchTotal}
              noun={kind === "tools" ? "tools" : "sites"}
            />
          </div>
          {/* Phones: one dropdown per filter instead of rows of chips, in the same row as the switch. */}
          <div className="flex shrink-0 gap-2 sm:hidden">
          <SelectDropdown
            label="Category"
            value={category}
            onChange={setCategory}
            options={[{ id: "", label: "All" }, ...CATEGORIES.filter((c) => categoryCounts[c.id]?.[curation] || c.id === category).map((c) => ({ id: c.id, label: c.label }))]}
          />
          {styleGroups(styles, Object.fromEntries(Object.entries(styleCounts).map(([id, n]) => [id, n[curation]]))).map((g) => {
            const ids = g.tags.map((t) => t.id);
            return (
              <MultiDropdown
                key={g.id}
                label={g.label}
                value={styles.filter((v) => ids.includes(v))}
                options={g.tags.map((t) => ({ id: t.id, label: t.label }))}
                onChange={(next) => setStyles([...styles.filter((v) => !ids.includes(v)), ...next].slice(-4))}
              />
            );
          })}
          </div>
        </div>
        <ActiveFilters value={styles} onChange={setStyles} />
      </div>
      <p aria-live="polite" className="flex min-h-6 flex-wrap items-center gap-x-2 text-sm text-muted-foreground tabular-nums">
        {matchTotal === total ? (
          <span>
            <b className="font-semibold text-foreground">{total.toLocaleString("en-US")}</b> {noun}.
          </span>
        ) : (
          <span>
            <b className="font-semibold text-foreground">{matchTotal.toLocaleString("en-US")}</b> of {total.toLocaleString("en-US")} {noun}.
          </span>
        )}
        <span className="hidden sm:inline">{kind === "tools" ? "Component libraries, generators and design tools. Not website references." : CURATION_NOTE[curation]}</span>
        {loading && (
          <span className="inline-flex items-center gap-1.5">
            <Orb label="Updating results" /> Updating…
          </span>
        )}
      </p>
      {list.length === 0 && !loading ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          Nothing matches. Try a broader word or clear the filters.
        </p>
      ) : (
        <ul ref={gridRef} {...roving} className="grid gap-x-4 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(17rem,1fr))]">
          {list.map((e, i) => (
            <ShowcaseCard
              key={e.id}
              entry={e}
              first={i < 5}
              lead={i === 0}
              editor={editor}
              onHidden={onHidden}
            />
          ))}
        </ul>
      )}
      {list.length < matchTotal && (
        <button
          ref={moreRef}
          type="button"
          disabled={loading}
          onClick={() => load(list.length)}
          className="mx-auto inline-flex min-h-11 items-center gap-2 rounded-full border bg-card px-5 text-sm font-semibold hover:border-ring/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-70"
        >
          {loading ? (
            <>
              <Orb label="Loading more" state="working" /> Loading…
            </>
          ) : (
            `Show more (${(matchTotal - list.length).toLocaleString("en-US")} left)`
          )}
        </button>
      )}
      <p className="max-w-[72ch] border-t pt-4 text-sm text-muted-foreground">
        Collected from around the web, refreshed daily, then curated: top picks are the sites design curators
        pick most plus our own staff picks, and dead or parked sites are removed. Screenshots are our own
        captures of each live site. Sponsored placements are left out.
      </p>
    </div>
  );
}

export function Directory({
  showcase,
  counts,
  initialFilters,
  initialTotal,
  initialSection,
  pagesStart,
  pageTypeCounts,
}: {
  showcase: ShowcaseEntry[];
  counts: Record<ShowcaseKind, KindCounts>;
  initialFilters: Filters;
  initialTotal: number;
  initialSection: Section;
  pagesStart: PagesStart;
  pageTypeCounts: Record<string, number>;
}) {
  return (
    <ShowcaseView
      initial={showcase}
      allCounts={counts}
      initialFilters={initialFilters}
      initialTotal={initialTotal}
      initialSection={initialSection}
      pagesStart={pagesStart}
      pageTypeCounts={pageTypeCounts}
    />
  );
}
