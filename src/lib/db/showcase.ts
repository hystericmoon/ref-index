import type { DbClient } from "./client";
import type { CollectionSource } from "@/lib/collections";
import { STYLES } from "@/lib/styles";

const STYLE_GROUP = new Map(STYLES.map((s) => [s.id, s.group]));

/** Joins picks from the same group with commas ("grid,bento"): a site needs any of a group's picks, and one from every group. */
function groupStyles(styles: string[]): string[] {
  const groups = new Map<string, string[]>();
  for (const id of styles) {
    const g = STYLE_GROUP.get(id) ?? id;
    groups.set(g, [...(groups.get(g) ?? []), id]);
  }
  return [...groups.values()].map((ids) => ids.join(","));
}

export type ShowcaseEntry = {
  id: string;
  name: string;
  url: string | null;
  platform: string;
  tags: string[];
  /** Public URL of a 1280×800 WebP of the site's first screen, when one was captured. */
  thumbUrl: string | null;
  /** The same picture 720px wide, for cards (null when there is no picture). */
  thumbSmallUrl: string | null;
  /** The picture is the site's own share image (og:image), not a screenshot: the site blocks capture scripts. */
  thumbIsShareImage: boolean;
  /** Chosen by an editor. */
  staffPick: boolean;
  /** How many galleries featured it. */
  galleryCount: number;
  /** Ids from src/lib/categories.ts. */
  categories: string[];
  /**
   * The first gallery page about it, linked only when the site has no live address. Gallery names
   * stay out of the public data: the site doesn't credit galleries (showcase_features is internal).
   */
  sourceUrl: string | null;
};

// Images live only on Cloudflare Pages (scripts/cdn-sync.ts uploads them; free traffic). The
// addresses come from .env.production and .env.local.
export const THUMBS = process.env.NEXT_PUBLIC_THUMBS_URL || "https://openrefs-thumbs.pages.dev";
export const DETAILS = process.env.NEXT_PUBLIC_DETAILS_URL || "https://openrefs-details.pages.dev";
export const THUMBS_SMALL = process.env.NEXT_PUBLIC_THUMBS_SM_URL || "https://openrefs-thumbs-sm.pages.dev";
const imageUrl = (path: string) => `${path.startsWith("img/details/") ? DETAILS : THUMBS}/${path}`;

// Cards are ~290-420 CSS px wide, so most screens need less than the 1280px thumbnail. Every thumbnail
// has a 720px copy at the same path on a third Pages project: scripts/cdn-sync.ts makes it before a
// capture is recorded.
const smallThumbUrl = (path: string | null) => (path ? `${THUMBS_SMALL}/${path}` : null);

/** top: staff picks only (the curated best-of) · all: every live entry. Dead sites are hidden, not shown. */
export type ShowcaseView = "top" | "all";
export const SHOWCASE_VIEWS: ShowcaseView[] = ["top", "all"];

/** website: design references · tools: UI libraries and design tools (categories ui-kit, design-tools). */
export type ShowcaseKind = "website" | "tools";
export const SHOWCASE_KINDS: ShowcaseKind[] = ["website", "tools"];

export type ShowcaseQuery = { kind?: ShowcaseKind; q?: string; medium?: string; gallery?: string; view?: ShowcaseView; category?: string; styles?: string[]; offset?: number; limit?: number };

/** One page of showcase items matching a search (the `search_showcase` RPC), newest first. */
export async function searchShowcase(db: DbClient, query: ShowcaseQuery = {}) {
  const { data, error } = await db.rpc("search_showcase", {
    p_query: query.q?.trim() || undefined,
    p_medium: query.medium || "all",
    p_gallery: query.gallery || undefined,
    p_offset: query.offset ?? 0,
    p_limit: query.limit ?? 60,
    p_view: query.view ?? "top",
    p_category: query.category || undefined,
    p_kind: query.kind ?? "website",
    // Only sent when set, so search keeps working before migration 20261111000300 is applied.
    ...(query.styles?.length ? { p_styles: groupStyles(query.styles) } : {}),
  });
  if (error) throw error;
  return {
    items: data.map(
      (row): ShowcaseEntry => ({
        id: row.id,
        name: row.name,
        url: row.url,
        platform: row.platform,
        tags: row.tags,
        thumbUrl: row.thumb_path ? imageUrl(row.thumb_path) : null,
        thumbSmallUrl: smallThumbUrl(row.thumb_path),
        thumbIsShareImage: row.thumb_is_share_image,
        staffPick: row.staff_pick,
        galleryCount: row.gallery_count,
        categories: row.categories,
        sourceUrl: row.url ? null : ((row.featured as { sourceUrl: string }[])[0]?.sourceUrl ?? null),
      }),
    ),
    total: Number(data[0]?.total ?? 0),
  };
}

export type CategoryCounts = Record<string, Record<ShowcaseView, number>>;

/** How many items each category holds in each view, by category id. */
export async function getCategoryCounts(db: DbClient, kind: ShowcaseKind = "website"): Promise<CategoryCounts> {
  const { data, error } = await db.rpc("showcase_category_counts", { p_kind: kind });
  if (error) throw error;
  return Object.fromEntries(
    data.map((row) => [row.category, { top: Number(row.top), all: Number(row.everything) }]),
  );
}

export type StyleCounts = Record<string, Record<ShowcaseView, number>>;

/** How many items carry each style tag (src/lib/styles.ts) in each view. Empty until the tags are filled. */
export async function getStyleCounts(db: DbClient, kind: ShowcaseKind = "website"): Promise<StyleCounts> {
  const { data, error } = await db.rpc("showcase_style_counts", { p_kind: kind });
  if (error) return {}; // the style migration isn't applied yet
  return Object.fromEntries(data.map((row) => [row.style, { top: Number(row.top), all: Number(row.everything) }]));
}

/** How many items each gallery has featured, A–Z. */
export async function listGalleryCounts(db: DbClient): Promise<[string, number][]> {
  const { data, error } = await db.rpc("showcase_gallery_counts");
  if (error) throw error;
  return data.map((row) => [row.gallery, Number(row.items)]);
}


/** How many entries each view holds. */
export async function getViewCounts(db: DbClient, kind: ShowcaseKind = "website"): Promise<Record<ShowcaseView, number>> {
  const { data, error } = await db.rpc("showcase_view_counts", { p_kind: kind });
  if (error) throw error;
  const row = data[0];
  return { top: Number(row?.top ?? 0), all: Number(row?.everything ?? 0) };
}

export type ReviewItem = { id: string; name: string; url: string | null; platform: string; thumbUrl: string | null; galleryCount: number; galleries: string[]; categories: string[]; aiFlag: string | null };

/** new: unreviewed sites · flagged: unreviewed sites the AI thinks look broken or low quality. */
export type ReviewQueueName = "new" | "flagged";

/** The editor's queue: unreviewed entries with a screenshot, most-featured (or most broken) first. */
export async function getReviewQueue(db: DbClient, limit = 24, queue: ReviewQueueName = "new"): Promise<ReviewItem[]> {
  const { data, error } = await db.rpc("showcase_review_queue", { p_limit: limit, p_queue: queue });
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    url: row.url,
    platform: row.platform,
    thumbUrl: row.thumb_path ? imageUrl(row.thumb_path) : null,
    galleryCount: row.gallery_count,
    galleries: row.galleries,
    categories: row.categories,
    aiFlag: row.ai_flag,
  }));
}

/** How many unreviewed sites wait in each queue. */
export async function getQueueCounts(db: DbClient): Promise<Record<ReviewQueueName, number>> {
  const { data, error } = await db.rpc("showcase_queue_counts");
  if (error) throw error;
  return { new: Number(data[0]?.new ?? 0), flagged: Number(data[0]?.flagged ?? 0) };
}

export type ReviewAction = "keep" | "feature" | "hide";

/** Records an editor's decision. The database refuses anyone who isn't an editor. */
export async function reviewItem(db: DbClient, id: string, action: ReviewAction) {
  const { error } = await db.rpc("review_showcase_item", { p_id: id, p_action: action });
  if (error) throw error;
}

/** Sets an item's categories by hand; the sorting scripts leave it alone afterwards. */
export async function setCategories(db: DbClient, id: string, categories: string[]) {
  const { error } = await db.rpc("set_showcase_categories", { p_id: id, p_categories: categories });
  if (error) throw error;
}

export async function isEditor(db: DbClient): Promise<boolean> {
  const { data, error } = await db.rpc("is_editor");
  if (error) return false;
  return data === true;
}

/** Detail captures from scripts/capture-details.ts, as public URLs. */
export type ShowcaseDetails = {
  full: string;
  /** Height of the full-page capture in CSS pixels at 1280 wide. */
  fullHeight: number;
  pages: { url: string; title: string; imageUrl: string; type: string | null }[];
};

export type ShowcaseItem = ShowcaseEntry & { status: string; details: ShowcaseDetails | null };

/** One showcase item for its detail page (/site/[id]), or null when it doesn't exist or is hidden. */
export async function getShowcaseItem(db: DbClient, id: string): Promise<ShowcaseItem | null> {
  const [{ data: row, error }, { data: features, error: featuresError }, { data: tagged }] = await Promise.all([
    db
      .from("showcase_items")
      .select("id, name, url, platform, tags, thumb_path, thumb_is_share_image, staff_pick, gallery_count, categories, status, details")
      .eq("id", id)
      .maybeSingle(),
    db.from("showcase_features").select("source_url").eq("item_id", id).order("first_seen").limit(1),
    db.from("showcase_pages").select("path, page_type").eq("item_id", id),
  ]);
  if (error) throw error;
  if (featuresError) throw featuresError;
  if (!row || row.status === "hidden") return null;
  const d = row.details as { full: string; fullHeight: number; pages: { path: string; url: string; title: string }[] } | null;
  return {
    id: row.id,
    name: row.name,
    url: row.url,
    platform: row.platform,
    tags: row.tags,
    thumbUrl: row.thumb_path ? imageUrl(row.thumb_path) : null,
    thumbSmallUrl: smallThumbUrl(row.thumb_path),
    thumbIsShareImage: row.thumb_is_share_image,
    staffPick: row.staff_pick,
    galleryCount: row.gallery_count,
    categories: row.categories,
    sourceUrl: row.url ? null : (features?.[0]?.source_url ?? null),
    status: row.status,
    details: d
      ? { full: imageUrl(d.full), fullHeight: d.fullHeight, pages: d.pages.map((p) => ({ url: p.url, title: p.title, imageUrl: imageUrl(p.path), type: tagged?.find((t) => t.path === p.path)?.page_type ?? null })) }
      : null,
  };
}

export type SimilarSite = Pick<ShowcaseEntry, "id" | "name" | "url" | "thumbUrl" | "thumbSmallUrl" | "thumbIsShareImage">;

/** Up to 6 listed websites that look like this one (showcase_similar), closest first. */
export async function getSimilarSites(db: DbClient, id: string): Promise<SimilarSite[]> {
  const { data, error } = await db
    .from("showcase_similar")
    // Both of the table's foreign keys point at showcase_items, so the embed names the one to follow.
    .select("rank, similar:showcase_items!showcase_similar_similar_id_fkey!inner(id, name, url, thumb_path, thumb_is_share_image)")
    .eq("item_id", id)
    .eq("similar.status", "listed")
    .eq("similar.kind", "website")
    .order("rank")
    .limit(6);
  if (error) throw error;
  return data.map(({ similar: s }) => ({
    id: s.id,
    name: s.name,
    url: s.url,
    thumbUrl: s.thumb_path ? imageUrl(s.thumb_path) : null,
    thumbSmallUrl: smallThumbUrl(s.thumb_path),
    thumbIsShareImage: s.thumb_is_share_image,
  }));
}

export type ShowcasePage = {
  /** 0 is the home page. */
  position: number;
  type: string | null;
  patterns: string[];
  title: string | null;
  /** The page's address on the live site. */
  url: string | null;
  imageUrl: string;
  /** A 720px copy of the top 16:10 of the capture, for cards. */
  smallUrl: string;
  /** A 1280px copy of the same top crop, for phones at 2-3x pixel density. */
  cropUrl: string;
  site: { id: string; name: string; url: string | null };
};

export type ShowcasePageQuery = { type?: string; pattern?: string; offset?: number; limit?: number };

/** One page of tagged page screenshots from listed sites (/pages, /pages.json), filtered by page type and pattern. */
export async function listShowcasePages(db: DbClient, query: ShowcasePageQuery = {}) {
  const limit = query.limit ?? 60;
  const offset = query.offset ?? 0;
  let q = db
    .from("showcase_pages")
    .select("position, page_type, patterns, title, url, path, showcase_items!inner(id, name, url, status)", { count: "exact" })
    .eq("showcase_items.status", "listed");
  if (query.type) q = q.eq("page_type", query.type);
  if (query.pattern) q = q.contains("patterns", [query.pattern]);
  const { data, error, count } = await q.order("item_id").order("position").range(offset, offset + limit - 1);
  if (error) throw error;
  return {
    items: data.map(
      (r): ShowcasePage => ({
        position: r.position,
        type: r.page_type,
        patterns: r.patterns,
        title: r.title,
        url: r.url,
        imageUrl: imageUrl(r.path),
        smallUrl: `${THUMBS_SMALL}/${r.path}`,
        cropUrl: `${THUMBS_SMALL}/${r.path.replace(/\.webp$/, "@1280.webp")}`,
        site: { id: r.showcase_items.id, name: r.showcase_items.name, url: r.showcase_items.url },
      }),
    ),
    total: count ?? 0,
  };
}

/** How many listed pages carry each page type. */
export async function getPageTypeCounts(db: DbClient): Promise<Record<string, number>> {
  const { data, error } = await db
    .from("showcase_pages")
    .select("page_type, showcase_items!inner(status)")
    .eq("showcase_items.status", "listed")
    .limit(5000);
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const r of data) if (r.page_type) counts[r.page_type] = (counts[r.page_type] ?? 0) + 1;
  return counts;
}

/** What a site's card picture shows, written by an AI model from the screenshot (showcase_descriptions). */
export type SiteLook = { background: string; accents: string; picture: string; mood: string; lettering: string };

type LookRow = Omit<SiteLook, "lettering"> & { lettering: string };
/** The lettering column ends with extra words that only help search. */
const toLook = (r: LookRow): SiteLook => ({
  background: r.background,
  accents: r.accents,
  picture: r.picture,
  mood: r.mood,
  lettering: r.lettering.replace(/ lettering font headline typography$/, ""),
});

export async function getSiteLook(db: DbClient, id: string): Promise<SiteLook | null> {
  const { data, error } = await db.from("showcase_descriptions").select("background, accents, picture, mood, lettering").eq("item_id", id).maybeSingle();
  if (error) throw error;
  return data ? toLook(data) : null;
}

export type CollectionSite = SimilarSite & { look: SiteLook | null };

/** Whether one of the words is part of the main background: "purple with white grid" is purple, "white with purple circle" isn't. */
const isMainBackground = (background: string, words: string[]) => {
  const main = background.toLowerCase().split(/\b(?:with|on|over)\b/)[0];
  return words.some((w) => new RegExp(`\\b${w}\\b`).test(main));
};

/** Listed sites with a screenshot that belong to a collection (src/lib/collections.ts), staff picks first. App Store pages are left out. */
export async function listCollection(db: DbClient, source: CollectionSource, limit: number): Promise<{ sites: CollectionSite[]; total: number }> {
  const byColour = "background" in source;
  // A colour's rows are checked one by one below, so it reads them all; the others read one page and a count.
  const look = `look:showcase_descriptions${byColour ? "!inner" : ""}(background, accents, picture, mood, lettering)` as "look:showcase_descriptions(background, accents, picture, mood, lettering)";
  let q = db
    .from("showcase_items")
    .select(`id, name, url, thumb_path, thumb_is_share_image, ${look}`, { count: "exact" })
    .eq("status", "listed")
    .eq("kind", "website")
    .in("platform", ["web", "3d"])
    .not("thumb_path", "is", null)
    .eq("thumb_is_share_image", false);
  if (byColour) q = q.or(source.background.map((w) => `background.ilike.%${w}%`).join(","), { referencedTable: "look" });
  else if ("category" in source) q = q.contains("categories", [source.category]);
  else q = q.contains("styles", [source.style]);
  const { data, error, count } = await q
    .order("staff_pick", { ascending: false })
    .order("gallery_count", { ascending: false })
    .order("first_seen", { ascending: false })
    .order("id")
    .limit(byColour ? 1000 : limit);
  if (error) throw error;
  const rows = byColour ? data.filter((r) => r.look && isMainBackground(r.look.background, source.background)) : data;
  return {
    total: byColour ? rows.length : (count ?? rows.length),
    sites: rows.slice(0, limit).map((r) => ({
      id: r.id,
      name: r.name,
      url: r.url,
      thumbUrl: r.thumb_path ? imageUrl(r.thumb_path) : null,
      thumbSmallUrl: smallThumbUrl(r.thumb_path),
      thumbIsShareImage: r.thumb_is_share_image,
      look: r.look ? toLook(r.look) : null,
    })),
  };
}

/**
 * Site pages worth listing in the sitemap: those with inner pages or a written description. The rest
 * (App Store pages, sites added since the last description run) say too little to be found on their own.
 */
export async function listSitemapSiteIds(db: DbClient): Promise<string[]> {
  const ids: string[] = [];
  const size = 1000; // the most rows Supabase returns at once
  for (let from = 0; ; from += size) {
    const { data, error } = await db
      .from("showcase_items")
      .select("id, has_details:details->full, look:showcase_descriptions(item_id)")
      .eq("status", "listed")
      .eq("kind", "website")
      .order("id")
      .range(from, from + size - 1);
    if (error) throw error;
    for (const r of data) if (r.has_details || r.look) ids.push(r.id);
    if (data.length < size) return ids;
  }
}
