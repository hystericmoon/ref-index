import { SiteCard } from "@/components/site-card";
import type { SimilarSite } from "@/lib/db/showcase";
import { cachedSimilarSites } from "@/lib/db/showcase-cache";

/**
 * Sites that look like this one. In the slide-up panel a card replaces the panel's history entry, so
 * closing it or pressing Back still returns to the list as it was. On the full page it opens as a
 * panel over the page, which keeps its scroll position underneath.
 */
export async function SimilarSites({ id, inPanel }: { id: string; inPanel: boolean }) {
  let sites: SimilarSite[];
  try {
    sites = await cachedSimilarSites(id);
  } catch (error) {
    console.error("Similar sites failed to load", error);
    return null;
  }
  if (!sites.length) return null;

  return (
    <section aria-labelledby="similar-sites" className="flex flex-col gap-5">
      <h2 id="similar-sites" className="shout px-3 text-3xl sm:text-5xl">
        Similar sites
      </h2>
      <ul className="grid grid-cols-2 gap-x-2.5 gap-y-6 sm:grid-cols-3">
        {sites.map((s, i) => (
          <li key={s.id} className="min-w-0">
            <SiteCard site={s} index={i} scroll={false} replace={inPanel} />
          </li>
        ))}
      </ul>
    </section>
  );
}
