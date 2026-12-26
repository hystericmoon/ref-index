import Link from "next/link";
import type { SimilarSite } from "@/lib/db/showcase";
import { cachedSimilarSites } from "@/lib/db/showcase-cache";
import { hostOf } from "./site-detail";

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
    <section aria-labelledby="similar-sites" className="flex flex-col gap-3">
      <h2 id="similar-sites" className="text-lg font-semibold tracking-tight">
        Similar sites
      </h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
        {sites.map((s) => (
          <li key={s.id} className="min-w-0">
            <Link href={`/site/${s.id}`} prefetch={false} scroll={false} replace={inPanel} className="group flex flex-col gap-2.5 focus-visible:outline-none">
              <span className="relative block aspect-[16/10] overflow-hidden rounded-2xl border bg-muted group-focus-visible:ring-[3px] group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background">
                {s.thumbSmallUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.thumbSmallUrl}
                    alt=""
                    width={720}
                    height={450}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                ) : (
                  <span aria-hidden="true" className="dot-grid flex size-full items-center justify-center p-3 text-center font-semibold tracking-tight text-balance break-words text-muted-foreground">
                    {s.name}
                  </span>
                )}
                {s.thumbSmallUrl && s.thumbIsShareImage && (
                  <span aria-hidden="true" className="absolute bottom-2 left-2 rounded-full border bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground">
                    Share image
                  </span>
                )}
              </span>
              <span className="flex min-w-0 flex-col gap-1 px-1">
                <span className="truncate font-semibold tracking-tight group-hover:underline">{s.name}</span>
                <span className="truncate font-mono text-[13px] text-muted-foreground sm:text-xs">{s.url ? hostOf(s.url) : "No live address"}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
