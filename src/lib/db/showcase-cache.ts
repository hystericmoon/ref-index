import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { findCollection } from "@/lib/collections";
import { SHOWCASE_KINDS, getCategoryCounts, getPageTypeCounts, getShowcaseItem, getSimilarSites, getSiteLook, getStyleCounts, getViewCounts, listCollection, listShowcasePages, listSitemapSiteIds, searchShowcase, type ShowcasePageQuery, type ShowcaseQuery } from "./showcase";

/**
 * Public showcase reads, kept in Next's data cache for 10 minutes so most visits skip the
 * round trips to Supabase. Editors' changes clear it at once (updateTag in the curate actions).
 */
export const SHOWCASE_TAG = "showcase";
const options = { revalidate: 600, tags: [SHOWCASE_TAG] };

/** One page of showcase items for the directory and /showcase.json. */
export const cachedShowcasePage = unstable_cache((query: ShowcaseQuery) => searchShowcase(createPublicClient(), query), ["showcase-page"], options);

/** Everything the directory shows besides the cards: counts per view and category, for each kind (galleries aren't credited). */
export const cachedDirectoryCounts = unstable_cache(
  async () => {
    const db = createPublicClient();
    const entries = await Promise.all(
      SHOWCASE_KINDS.map(async (kind) => {
        const [viewCounts, categoryCounts, styleCounts] = await Promise.all([getViewCounts(db, kind), getCategoryCounts(db, kind), getStyleCounts(db, kind)]);
        return [kind, { viewCounts, categoryCounts, styleCounts }] as const;
      }),
    );
    return Object.fromEntries(entries) as Record<(typeof SHOWCASE_KINDS)[number], (typeof entries)[number][1]>;
  },
  ["directory-counts"],
  options,
);

/** One site for its detail page or panel. */
export const cachedShowcaseItem = unstable_cache((id: string) => getShowcaseItem(createPublicClient(), id), ["showcase-item"], options);

/** A site's "Similar sites". Errors are thrown, so a failed read isn't cached as an empty list. */
export const cachedSimilarSites = unstable_cache((id: string) => getSimilarSites(createPublicClient(), id), ["similar-sites"], options);

/** One page of tagged page screenshots (/pages and /pages.json). */
export const cachedShowcasePages = unstable_cache((query: ShowcasePageQuery) => listShowcasePages(createPublicClient(), query), ["showcase-pages"], options);

/** Counts per page type, for the /pages filter chips. */
export const cachedPageTypeCounts = unstable_cache(() => getPageTypeCounts(createPublicClient()), ["page-type-counts"], options);

/** What a site's picture shows, for its detail page. */
export const cachedSiteLook = unstable_cache((id: string) => getSiteLook(createPublicClient(), id), ["site-look"], options);

/** A collection's sites, by its slug. */
export const cachedCollection = unstable_cache(
  async (slug: string, limit: number) => {
    const collection = findCollection(slug);
    return collection ? listCollection(createPublicClient(), collection.source, limit) : { sites: [], total: 0 };
  },
  ["collection"],
  options,
);

/** The site pages in the sitemap. */
export const cachedSitemapSiteIds = unstable_cache(() => listSitemapSiteIds(createPublicClient()), ["sitemap-sites"], options);
