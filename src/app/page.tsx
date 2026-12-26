import type { Metadata } from "next";
import { AGENT_LINKS, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/brand";
import { CATEGORY_IDS } from "@/lib/categories";
import { collectionForFilter } from "@/lib/collections";
import { parseStyles } from "@/lib/styles";
import { SHOWCASE_KINDS, SHOWCASE_VIEWS, THUMBS, THUMBS_SMALL, type ShowcaseKind, type ShowcaseView } from "@/lib/db/showcase";
import { cachedDirectoryCounts, cachedPageTypeCounts, cachedShowcasePage, cachedShowcasePages } from "@/lib/db/showcase-cache";
import { PAGE_PATTERN_IDS, PAGE_TYPE_IDS } from "@/lib/page-types";
import { Directory } from "./directory";

/**
 * The HTML carries the first few rows of top picks (less to send, hydrate and lay out); the grid
 * fetches the next batch from /showcase.json as you scroll near its end.
 */
const FIRST_SCREEN = 24;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * One title and one main address per kind of view, so search engines don't see every mix of filters as
 * its own page. A single category or style points to its collection page.
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const view = (title: string, description: string, canonical: string): Metadata => ({
    title: { absolute: title },
    description,
    alternates: { canonical, types: AGENT_LINKS },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: canonical },
    twitter: { card: "summary_large_image", title, description },
  });
  if (params.show === "pages")
    return view(`Web page designs by type · ${SITE_NAME}`, "Screenshots of pricing, about, contact and other pages from well-designed websites, sorted by page type. Free to browse.", "/?show=pages");
  if (params.kind === "tools") return view(`UI libraries and design tools · ${SITE_NAME}`, "Component libraries, animated components and design tools for building websites, in one free list.", "/?kind=tools");
  const styles = parseStyles(typeof params.style === "string" ? params.style : "");
  const { category, q } = params;
  const collection =
    q ? undefined : typeof category === "string" && category && !styles.length ? collectionForFilter({ category }) : !category && styles.length === 1 ? collectionForFilter({ style: styles[0] }) : undefined;
  if (collection) return view(`${collection.title} · ${SITE_NAME}`, collection.intro, `/collections/${collection.slug}`);
  return view(`${SITE_NAME}: website design inspiration, free`, SITE_DESCRIPTION, "/");
}

export default async function Home({ searchParams }: Props) {
  // Filters live in the URL, so a shared link or the Back button shows the same results.
  const params = await searchParams;
  const one = (k: string) => (typeof params[k] === "string" ? params[k] : "");
  const kind: ShowcaseKind = SHOWCASE_KINDS.includes(one("kind") as ShowcaseKind) ? (one("kind") as ShowcaseKind) : "website";
  const filters = {
    kind,
    q: one("q").slice(0, 100),
    styles: parseStyles(one("style")),
    // Tools have no staff picks yet, so they always show everything.
    view: kind === "tools" ? ("all" as const) : SHOWCASE_VIEWS.includes(one("view") as ShowcaseView) ? (one("view") as ShowcaseView) : "top",
    category: CATEGORY_IDS.has(one("category")) ? one("category") : "",
  };
  // The Pages list (single page screenshots) is the same screen with another list in it: ?show=pages.
  const section = one("show") === "pages" ? ("pages" as const) : ("sites" as const);
  const pType = PAGE_TYPE_IDS.has(one("type")) ? one("type") : "";
  const pPattern = PAGE_PATTERN_IDS.has(one("pattern")) ? one("pattern") : "";
  // Galleries are not credited on the public site, so their names and counts are not shown here.
  const [showcase, counts, pageTypeCounts, pagesData] = await Promise.all([
    cachedShowcasePage({ ...filters, limit: FIRST_SCREEN }),
    cachedDirectoryCounts(),
    cachedPageTypeCounts(),
    section === "pages" ? cachedShowcasePages({ type: pType || undefined, pattern: pPattern || undefined, offset: 0, limit: 48 }) : Promise.resolve(null),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-6 px-4 pb-24 sm:px-6 lg:px-10">
      {/* The first cards' pictures come from Cloudflare Pages: open that connection while the HTML streams (React moves it into <head>). */}
      <link rel="preconnect" href={THUMBS_SMALL} />
      <link rel="preconnect" href={THUMBS} />
      <header className="flex flex-col gap-2 pt-4 sm:pt-10">
        <h1 className="max-w-[24ch] text-[1.75rem] leading-tight font-semibold tracking-[-0.035em] text-balance sm:text-5xl">{SITE_TAGLINE}</h1>
        {/* Phones get the pictures sooner: the intro and the agents link (now in the footer) are for wider screens. */}
        <p className="hidden max-w-[60ch] text-pretty text-muted-foreground sm:block sm:text-lg">
          {SITE_NAME} collects well-designed sites from around the web, keeps the ones worth your time, and lets
          you search all of them at once. No paywall, no sign-up to browse.
        </p>
      </header>
      <Directory
        showcase={showcase.items}
        counts={counts}
        initialFilters={filters}
        initialTotal={showcase.total}
        initialSection={section}
        pagesStart={{ type: pType, pattern: pPattern, data: pagesData }}
        pageTypeCounts={pageTypeCounts}
      />
    </main>
  );
}
