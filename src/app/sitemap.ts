import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/brand";
import { COLLECTIONS } from "@/lib/collections";
import { cachedSitemapSiteIds } from "@/lib/db/showcase-cache";

export const revalidate = 3600;

/** The page list for search engines: the main pages, the collections, the resources, and every site page with enough to read. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const ids = await cachedSitemapSiteIds();
  // "&" must be written as &amp; in XML, and Next doesn't do it: keep these addresses to one parameter.
  return ["/", "/?show=pages", "/?show=resources", "/collections", ...COLLECTIONS.map((c) => `/collections/${c.slug}`), ...ids.map((id) => `/site/${id}`)].map((path) => ({ url: SITE_URL + path }));
}
