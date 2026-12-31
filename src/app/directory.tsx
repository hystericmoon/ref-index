"use client";

import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { memo, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { amEditor } from "@/app/curate/actions";
import { mightBeSignedIn } from "@/components/header-account";
import { BrowseSwitch, type BrowseView } from "@/components/browse-switch";
import { MultiDropdown, SelectDropdown } from "@/components/filter-dropdown";
import { Chip, LogoLoader, SlideSwitch, Spinner, Star, Watchers } from "@/components/motion";
import { SearchField } from "@/components/search-field";
import { useWall, WallFill } from "@/components/wall";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CATEGORIES } from "@/lib/categories";
import type { CategoryCounts, ShowcaseEntry, ShowcaseView as Curation, StyleCounts } from "@/lib/db/showcase";
import { shapeProps } from "@/lib/shapes";
import { STYLE_GROUPS, STYLES } from "@/lib/styles";
import { rememberTile } from "@/lib/tile-origin";
import { PagesPanel, type PagesResult } from "./pages-panel";
import type { ResourcesPanelProps } from "./resources-panel";
import { ViewToggle } from "./view-toggle";

// Curation controls only load for editors, so visitors don't download them.
const EditorTools = dynamic(() => import("@/app/curate/editor-tools").then((m) => m.EditorTools));

// The resources list is written into the code, so it only downloads with its tab.
let loadedPanel: ComponentType<ResourcesPanelProps> | null = null;
const loadResources = () => import("./resources-panel").then((m) => (loadedPanel = m.ResourcesPanel));
const LazyResourcesPanel = dynamic(() => import("./resources-panel").then((m) => m.ResourcesPanel), { loading: () => <div aria-hidden="true" className="min-h-[200vh]" /> });

/** Once downloaded, the tab renders at once: a lazy component would show its blank placeholder for 300 ms, in the middle of the flood. */
function ResourcesPanel(props: ResourcesPanelProps) {
  const [Panel] = useState<ComponentType<ResourcesPanelProps>>(() => loadedPanel ?? LazyResourcesPanel);
  return <Panel {...props} />;
}

/** How wide a card's picture shows: one column fills the screen on phones; in the grid a card is at most ~420px. */
const CARD_SIZES = "(max-width: 600px) calc(100vw - 2rem), 420px";

const PLATFORM_LABEL: Record<string, string> = { web: "Web", "3d": "3D", ios: "iOS", android: "Android", mobile: "App" };

type Filters = { view: Curation; q: string; category: string; styles: string[] };

/** Which list the page shows: whole sites, single pages, or design resources. */
export type Section = BrowseView;

/** The Resources list's filters from the address. */
export type ResourcesStart = { type: string; free: boolean; q: string };

/** The list an address asks for. `?kind=tools` is the old address of the resources. */
const sectionOf = (params: { get: (k: string) => string | null }): Section =>
  params.get("show") === "pages" ? "pages" : params.get("show") === "resources" || params.get("kind") === "tools" ? "resources" : "sites";

/** The Pages list's filters from the address, and the server's first batch for them (only when the address asks for Pages). */
export type PagesStart = { type: string; pattern: string; data: PagesResult | null };

/** Everything the directory shows besides the cards. */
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
function useUrlState({
  view,
  q,
  category,
  styles,
  section,
  pType,
  pPattern,
  rType,
  rFree,
  rQ,
  plain,
}: Filters & { section: Section; pType: string; pPattern: string; rType: string; rFree: boolean; rQ: string; plain: boolean }) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const set = (k: string, v: string) => (v ? params.set(k, v) : params.delete(k));
    // Old links may still carry the gallery filter or the tools list, which no longer exist.
    for (const k of ["kind", "gallery"]) params.delete(k);
    if (section === "sites") {
      for (const k of ["show", "type", "pattern", "free"]) params.delete(k);
      set("view", view === "top" ? "" : view);
      set("q", q.trim());
      set("category", category);
      set("style", styles.join(","));
    } else {
      set("show", section);
      for (const k of ["view", "category", "style", "offset"]) params.delete(k);
      set("type", section === "pages" ? pType : rType);
      set("pattern", section === "pages" ? pPattern : "");
      set("free", section === "resources" && rFree ? "1" : "");
      set("q", section === "resources" ? rQ.trim() : "");
    }
    // Plain pictures are the default; only the wall of shapes needs saying.
    set("look", plain ? "" : "shapes");
    const search = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${search ? `?${search}` : ""}`);
  }, [view, q, category, styles, section, pType, pPattern, rType, rFree, rQ, plain]);
}

/** What the search box suggests while it is empty, one after another. */
const HINTS = ["Try red", "Try calm", "Try mountains", "Try big type", "Try a purple sphere"];

type ShowcasePage = { items: ShowcaseEntry[]; total: number };

function showcaseUrl(view: Curation, q: string, category: string, styles: string[], offset: number) {
  const params = new URLSearchParams();
  if (view !== "top") params.set("view", view);
  if (q.trim()) params.set("q", q.trim());
  if (category) params.set("category", category);
  if (styles.length) params.set("style", styles.join(","));
  if (offset) params.set("offset", String(offset));
  return `/showcase.json${params.size ? `?${params}` : ""}`;
}

/** One scrolling row of category chips: what kind of site, then what field. Empty categories are left out; counts live in the tooltip. */
function CategoryChips({ value, onChange, counts }: { value: string; onChange: (id: string) => void; counts: Record<string, number> }) {
  const chip = (id: string, label: string, n?: number) => (
    <Chip key={id || "all"} on={value === id} title={n === undefined ? undefined : `${n.toLocaleString("en-US")} sites`} onClick={() => onChange(value === id ? "" : id)}>
      {label}
    </Chip>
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
        <Star className="mx-1 h-4 shrink-0 self-center" />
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
      className={`absolute top-1/2 ${side === "left" ? "left-0" : "right-0"} inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-foreground text-background`}
    >
      <Icon className="size-5" strokeWidth={3} aria-hidden="true" />
    </button>
  );
}

/** Style, layout and colour tags that have sites (or are on), grouped. Several can be on at once (any pick within a group, every group used). */
function styleGroups(value: string[], counts: Record<string, number>) {
  return STYLE_GROUPS.map((g) => ({ ...g, tags: STYLES.filter((t) => t.group === g.id && (counts[t.id] || value.includes(t.id))) })).filter((g) => g.tags.length);
}

/** The Filters button and its side panel (full width on phones). Hidden until tags exist. */
function FiltersMenu({ value, onChange, counts, matches }: { value: string[]; onChange: (ids: string[]) => void; counts: Record<string, number>; matches: number }) {
  const groups = styleGroups(value, counts);
  if (!groups.length) return null;
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-card px-4 text-[15px] font-bold text-card-foreground transition-[background-color,color,scale] duration-200 hover:bg-foreground hover:text-background active:scale-95"
        >
          <SlidersHorizontal className="size-4 transition-[rotate] duration-500 ease-snap group-hover:rotate-180 motion-reduce:transition-none" strokeWidth={2.5} aria-hidden="true" />
          Filters
          {value.length > 0 && (
            <span className="inline-flex size-6 items-center justify-center rounded-full bg-tomato text-[13px] font-bold text-ink">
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
              <h3 id={`filter-${g.id}`} className="mb-3 text-base font-bold">
                {g.label}
              </h3>
              <div role="group" aria-labelledby={`filter-${g.id}`} className="flex flex-wrap gap-1.5">
                {g.tags.map((t) => (
                  <Chip
                    key={t.id}
                    on={value.includes(t.id)}
                    title={`${(counts[t.id] ?? 0).toLocaleString("en-US")} sites`}
                    onClick={() => onChange(value.includes(t.id) ? value.filter((v) => v !== t.id) : [...value, t.id].slice(-4))}
                  >
                    {t.label}
                  </Chip>
                ))}
              </div>
            </section>
          ))}
        </div>
        <SheetFooter className="flex-row items-center justify-between">
          <button
            type="button"
            disabled={!value.length}
            onClick={() => onChange([])}
            className="min-h-12 rounded-full px-4 font-bold hover:bg-muted disabled:opacity-50"
          >
            Clear all
          </button>
          <SheetClose asChild>
            <button
              type="button"
              className="slit min-h-12 rounded-full bg-primary px-6 font-bold text-primary-foreground"
            >
              Show {matches.toLocaleString("en-US")} sites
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
              className="x-turn inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground pr-3 pl-4 text-[15px] font-medium text-background"
            >
              {label}
              <X className="size-4" strokeWidth={3} aria-hidden="true" />
              <span className="sr-only"> (remove filter)</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * One site, as a shape on the wall or as a plain picture. Memoized: typing in search or switching filters
 * re-renders the controls, not every card.
 */
const ShowcaseCard = memo(function ShowcaseCard({
  entry: e,
  index,
  plain,
  editor,
  onHidden,
}: {
  entry: ShowcaseEntry;
  index: number;
  plain: boolean;
  editor: boolean;
  onHidden: (id: string) => void;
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
  // The whole shape opens the site's panel over the list; the panel links to the live site.
  const link = {
    href: site,
    prefetch: false,
    scroll: false,
    onPointerEnter: prefetchSoon,
    onPointerLeave: cancelPrefetch,
    onTouchStart: prefetchSoon,
    onTouchMove: cancelPrefetch,
    onFocus: prefetch,
    onClick: (ev: React.MouseEvent<HTMLElement>) => rememberTile(ev.currentTarget),
    "aria-label": `${e.name}: full page and inner pages${e.thumbIsShareImage ? " (picture is the site's share image)" : ""}`,
  };
  const picture = e.thumbUrl ? (
    // A plain img: next/image doesn't take a hand-written srcSet. Cards are at most ~420 CSS px wide
    // (full width under 640px), so most screens get the 720px copy and only 2x+ screens the 1280px one.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={e.thumbUrl}
      srcSet={e.thumbSmallUrl ? `${e.thumbSmallUrl} 720w, ${e.thumbUrl} 1280w` : undefined}
      sizes={e.thumbSmallUrl ? CARD_SIZES : undefined}
      alt=""
      width={1280}
      height={800}
      loading={index < 5 ? "eager" : "lazy"}
      // Only the first picture: on phones it is the largest thing painted, and the others would compete with it.
      fetchPriority={index === 0 ? "high" : "auto"}
      decoding="async"
      className={plain ? "size-full object-cover object-top transition-transform duration-500 ease-snap group-hover:scale-105 motion-reduce:transition-none" : undefined}
    />
  ) : (
    <span className="shape-name">{e.name}</span>
  );
  if (!plain)
    return (
      <li className="shape" {...shapeProps(index, { dark: e.tags.includes("dark") })}>
        <Link {...link} className="shape-face">
          <span className="shape-slit">{picture}</span>
          <span aria-hidden="true" className="shape-tag">
            {e.name}
          </span>
        </Link>
      </li>
    );
  return (
    <li className="flex min-w-0 flex-col gap-2">
      <Link {...link} className="group relative block aspect-[16/10] overflow-hidden rounded-lg bg-card">
        {picture}
      </Link>
      <div className="flex items-baseline justify-between gap-3 px-1">
        <a
          href={href}
          target="_blank"
          rel="noopener"
          // One tab stop per card: the picture link above is it, and its panel links to the live site.
          // Pointer and screen-reader users still reach this link directly.
          tabIndex={-1}
          className="flex min-h-11 min-w-11 items-center font-bold break-words hover:underline sm:min-h-0"
        >
          {e.name}
          <span className="sr-only"> (opens in new tab)</span>
        </a>
        <span className="truncate text-sm text-muted-foreground">{e.url ? hostOf(e.url) : (PLATFORM_LABEL[e.platform] ?? e.platform)}</span>
      </div>
      {editor && <EditorTools item={e} onHidden={() => onHidden(e.id)} />}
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
  resourcesStart,
  initialPlain,
  heading,
}: {
  initial: ShowcaseEntry[];
  allCounts: KindCounts;
  initialFilters: Filters;
  initialTotal: number;
  initialSection: Section;
  pagesStart: PagesStart;
  pageTypeCounts: Record<string, number>;
  resourcesStart: ResourcesStart;
  initialPlain: boolean;
  heading: ReactNode;
}) {
  const [plain, setPlain] = useState(initialPlain);
  const [section, setSection] = useState<Section>(initialSection);
  const [pType, setPType] = useState(pagesStart.type);
  const [pPattern, setPPattern] = useState(pagesStart.pattern);
  const [rType, setRType] = useState(resourcesStart.type);
  const [rFree, setRFree] = useState(resourcesStart.free);
  const [rQ, setRQ] = useState(resourcesStart.q);
  // Filtering and paging run in the database; the page ships the first 24 matches for the URL's filters.
  const [curation, setCuration] = useState<Curation>(initialFilters.view);
  const { viewCounts: counts, categoryCounts, styleCounts } = allCounts;
  const total = counts[curation];
  const [entries, setEntries] = useState(initial);
  const [matchTotal, setMatchTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  // Replacing the results slams the wall shut until the new ones arrive; adding to the end doesn't.
  const [replacing, setReplacing] = useState(false);
  const [q, setQ] = useState(initialFilters.q);
  const [category, setCategory] = useState(initialFilters.category);
  const [styles, setStyles] = useState(initialFilters.styles);
  useUrlState({ view: curation, q, category, styles, section, pType, pPattern, rType, rFree, rQ, plain });
  // A link to another list while already here (the footer's Resources) keeps this component, so follow the
  // address. Other paths are a site's panel open over the list, which stays as it is.
  const pathname = usePathname();
  const search = useSearchParams();
  const asked = pathname === "/" ? sectionOf(search) : null;
  const [lastAsked, setLastAsked] = useState(asked);
  if (asked !== lastAsked) {
    setLastAsked(asked);
    if (asked) setSection(asked);
  }
  // Fetch the resources tab when the browser has nothing else to do, so switching to it is quick.
  useEffect(() => {
    if (typeof window.requestIdleCallback !== "function") {
      const t = window.setTimeout(loadResources, 2000);
      return () => window.clearTimeout(t);
    }
    const id = window.requestIdleCallback(() => void loadResources());
    return () => window.cancelIdleCallback(id);
  }, []);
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
    if (!offset) setReplacing(true);
    try {
      const res = await fetch(showcaseUrl(curation, q, category, styles, offset));
      if (!res.ok) throw new Error(String(res.status));
      const page = (await res.json()) as ShowcasePage;
      if (id !== request.current) return;
      setEntries((prev) => (offset ? [...prev, ...page.items] : page.items));
      setMatchTotal(page.total);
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
  }, [curation, q, category, styles]);

  const list = entries;
  const gridRef = useRef<HTMLUListElement>(null);
  const roving = useRovingGrid(gridRef, list);
  const typing = q.trim() !== "";
  useWall(gridRef, `${plain}:${section}:${list.length}:${list[0]?.id}:${list.at(-1)?.id}`, {
    // A search asks "which ones?", so its answers stand open; browsing keeps them ajar.
    rest: typing ? 0.84 : category || styles.length ? 0.4 : 0.1,
    shut: replacing,
    on: section === "sites" && list.length > 0,
  });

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

  const top = (
    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
      {heading}
      <BrowseSwitch current={section} onSelect={setSection} />
    </div>
  );
  if (section === "pages") {
    return (
      <div data-ground="pages" className="flex flex-col gap-5">
        {top}
        <PagesPanel
          type={pType}
          pattern={pPattern}
          onType={setPType}
          onPattern={setPPattern}
          counts={pageTypeCounts}
          plain={plain}
          onPlain={setPlain}
          // The server's batch only fits the address it was built for.
          initial={pagesStart.data && pType === pagesStart.type && pPattern === pagesStart.pattern ? pagesStart.data : null}
        />
      </div>
    );
  }
  if (section === "resources") {
    return (
      <div data-ground="tools" className="flex flex-col gap-4 sm:gap-5">
        {top}
        <ResourcesPanel q={rQ} onQ={setRQ} type={rType} onType={setRType} free={rFree} onFree={setRFree} plain={plain} onPlain={setPlain} />
      </div>
    );
  }

  return (
    <div data-ground="sites" className="flex flex-col gap-4 sm:gap-5" aria-busy={loading}>
      {top}
      <SearchField id="showcase-q" label="Search showcase" value={q} onChange={setQ} hints={HINTS} busy={replacing} />
      {/* One toolbar that stays in view while the grid scrolls. On phones it is a single row that scrolls sideways. */}
      <div className="sticky top-0 z-30 -mx-3 flex flex-col gap-2 bg-background px-3 py-2 sm:-mx-5 sm:px-5">
        <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 lg:flex-nowrap [&::-webkit-scrollbar]:hidden">
          <SlideSwitch
            label="Collection"
            value={curation}
            onChange={setCuration}
            options={(["top", "all"] as const).map((c) => ({
              value: c,
              label: (
                <>
                  {CURATION_LABEL[c]} <span className="ml-1 hidden text-sm opacity-75 sm:inline">{counts[c].toLocaleString("en-US")}</span>
                </>
              ),
            }))}
          />
          <CategoryChips
            value={category}
            onChange={setCategory}
            counts={Object.fromEntries(Object.entries(categoryCounts).map(([id, n]) => [id, n[curation]]))}
          />
          <div className="ml-auto hidden gap-2 sm:flex lg:ml-0">
            <ViewToggle plain={plain} onChange={setPlain} />
            <FiltersMenu
              value={styles}
              onChange={setStyles}
              counts={Object.fromEntries(Object.entries(styleCounts).map(([id, n]) => [id, n[curation]]))}
              matches={matchTotal}
            />
          </div>
          {/* Phones: one dropdown per filter instead of rows of chips, in the same row as the switch. */}
          <div className="flex shrink-0 gap-2 sm:hidden">
          <ViewToggle plain={plain} onChange={setPlain} />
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
      <p aria-live="polite" className="flex min-h-6 flex-wrap items-center gap-x-2 text-base tabular-nums">
        {matchTotal === total ? (
          <span>
            <b className="font-bold">{total.toLocaleString("en-US")}</b> sites and apps.
          </span>
        ) : (
          <span>
            <b className="font-bold">{matchTotal.toLocaleString("en-US")}</b> of {total.toLocaleString("en-US")} sites and apps.
          </span>
        )}
        <span className="hidden sm:inline">{CURATION_NOTE[curation]}</span>
        {loading && (
          <span className="inline-flex items-center gap-1.5">
            <Spinner label="Updating results" /> Updating…
          </span>
        )}
      </p>
      {list.length === 0 && !loading ? (
        <Watchers>
          <p className="shout text-3xl sm:text-5xl">Nothing here but us</p>
          <p className="max-w-[44ch] text-lg">No site matches that. Try a broader word, or clear the filters.</p>
        </Watchers>
      ) : (
        <ul ref={gridRef} {...roving} className={plain ? "grid gap-x-3 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(17rem,1fr))]" : "wall"}>
          {list.map((e, i) => (
            <ShowcaseCard
              key={e.id}
              entry={e}
              index={i}
              plain={plain}
              editor={editor}
              onHidden={onHidden}
            />
          ))}
          {!plain && <WallFill />}
        </ul>
      )}
      {list.length < matchTotal && (
        <button
          ref={moreRef}
          type="button"
          disabled={loading}
          onClick={() => load(list.length)}
          className="slit mx-auto mt-4 inline-flex min-h-16 min-w-64 items-center justify-center rounded-full bg-primary px-8 text-lg font-bold text-primary-foreground"
        >
          {loading ? (
            <LogoLoader label="Loading more" className="h-7" />
          ) : (
            `Show more (${(matchTotal - list.length).toLocaleString("en-US")} left)`
          )}
        </button>
      )}
      <p className="max-w-[72ch] pt-6 text-base text-muted-foreground">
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
  resourcesStart,
  initialPlain,
  heading,
}: {
  showcase: ShowcaseEntry[];
  counts: KindCounts;
  initialFilters: Filters;
  initialTotal: number;
  initialSection: Section;
  pagesStart: PagesStart;
  pageTypeCounts: Record<string, number>;
  resourcesStart: ResourcesStart;
  initialPlain: boolean;
  heading: ReactNode;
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
      resourcesStart={resourcesStart}
      initialPlain={initialPlain}
      heading={heading}
    />
  );
}
