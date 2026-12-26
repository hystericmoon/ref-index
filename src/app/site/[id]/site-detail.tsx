import Image from "next/image";
import Link from "next/link";
import { cache, Suspense } from "react";
import { Star } from "@/components/motion";
import { CATEGORIES } from "@/lib/categories";
import { collectionForFilter } from "@/lib/collections";
import { DETAILS, type ShowcaseItem } from "@/lib/db/showcase";
import { cachedShowcaseItem } from "@/lib/db/showcase-cache";
import { pageTypeLabel } from "@/lib/page-types";
import { hostOf } from "@/lib/utils";
import { DesignNote } from "./design-note";
import { SimilarSites } from "./similar-sites";
import { SiteLook } from "./site-look";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Section headings on this page. */
const HEADING = "shout px-3 text-3xl sm:text-5xl";
const PLATFORM_LABEL: Record<string, string> = { web: "Web", "3d": "3D", ios: "iOS", android: "Android", mobile: "App" };

/** One showcase item by id, once per request (shared by the full page and the slide-up panel). */
export const loadSite = cache(async (id: string) => (UUID.test(id) ? cachedShowcaseItem(id) : null));

/** One showcase site: its full home page and a few inner pages, with a link to the site. */
export function SiteDetail({ item, inPanel = false }: { item: ShowcaseItem; inPanel?: boolean }) {
  const href = item.url ?? item.sourceUrl;
  const labels = item.categories.flatMap((id) => {
    const label = CATEGORIES.find((x) => x.id === id)?.label;
    return label ? [{ label, slug: collectionForFilter({ category: id })?.slug }] : [];
  });
  const d = item.details;

  return (
    <>
      {/* Detail captures come from their own Cloudflare Pages project: connect early (React moves this into <head>). */}
      {d && <link rel="preconnect" href={DETAILS} />}
      <header className="grid items-stretch gap-6 lg:grid-cols-[1.7fr_1fr] lg:gap-8">
        <div className="overflow-hidden rounded-md bg-muted">
          {item.thumbUrl ? (
            <Image
              src={item.thumbUrl}
              alt={item.thumbIsShareImage ? `The share image ${item.name} publishes for link previews.` : `The top of ${item.name}'s home page.`}
              width={1280}
              height={800}
              unoptimized
              loading="eager"
              fetchPriority="high"
              className="aspect-[16/10] h-full w-full object-cover object-top"
            />
          ) : (
            <p className="shout grid aspect-[16/10] place-items-center p-8 text-center text-4xl">No picture of this site yet</p>
          )}
        </div>
        <div className="rise flex min-w-0 flex-col items-start gap-5 px-3 pb-2 lg:px-0 lg:pt-2 lg:pr-6">
          <div className="@container w-full">
            {/* Sized so the longest word fits the column in one piece. */}
            <h1 className="shout break-words" style={{ fontSize: `clamp(1.5rem, ${(100 / (Math.max(...item.name.split(/\s+/).map((w) => w.length)) * 0.7)).toFixed(1)}cqi, 4.5rem)` }}>
              {item.name}
            </h1>
          </div>
          <p className="text-lg">
            {item.url ? hostOf(item.url) : (PLATFORM_LABEL[item.platform] ?? item.platform)}
            {item.staffPick && (
              <span className="ml-3 inline-flex items-center gap-1.5 font-bold">
                <Star className="size-4" /> Staff pick
              </span>
            )}
          </p>
          <Suspense>
            <SiteLook id={item.id} />
          </Suspense>
          <ul className="flex flex-wrap gap-1.5">
            {labels.map((l) => (
              <li key={l.label}>
                {l.slug ? (
                  <Link href={`/collections/${l.slug}`} prefetch={false} className="inline-flex min-h-11 items-center rounded-full bg-card px-4 text-[15px] font-medium text-card-foreground transition-colors duration-200 hover:bg-foreground hover:text-background">
                    {l.label}
                  </Link>
                ) : (
                  <span className="inline-flex min-h-11 items-center rounded-full bg-card px-4 text-[15px] font-medium text-card-foreground">{l.label}</span>
                )}
              </li>
            ))}
          </ul>
          {href && (
            <a href={href} target="_blank" rel="noopener" className="slit inline-flex min-h-16 items-center justify-center rounded-full bg-primary px-9 text-xl font-bold text-primary-foreground lg:mt-auto">
              Visit site
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          {!d && item.thumbUrl && (
            <p className="text-[15px] text-muted-foreground">
              {item.thumbIsShareImage
                ? "This is the site's own share image, not a screenshot: the site blocks capture scripts."
                : "Full-page and inner-page captures are made for Top picks."}
            </p>
          )}
        </div>
      </header>

      {d && d.pages.length > 0 && (
        <section aria-labelledby="inner-pages" className="flex flex-col gap-5">
          <h2 id="inner-pages" className={HEADING}>
            Inner pages
          </h2>
          <ul className="grid gap-x-2.5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {d.pages.map((p) => (
              <li key={p.imageUrl} className="flex min-w-0 flex-col gap-2">
                <a href={p.url} target="_blank" rel="noopener" className="group flex flex-col gap-2">
                  <span className="block aspect-[16/10] overflow-hidden rounded-md bg-muted">
                    <Image
                      src={p.imageUrl}
                      alt=""
                      width={1280}
                      height={800}
                      unoptimized
                      loading="lazy"
                      fetchPriority="auto"
                      className="size-full object-cover object-top transition-transform duration-500 ease-snap group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </span>
                  {/* relative: the sr-only text inside is absolutely placed and must be clipped here, or phones scroll sideways. */}
                  <span className="relative truncate px-2 text-lg font-bold group-hover:underline">
                    {p.title || hostOf(p.url)}
                    {p.type && <span className="font-normal text-muted-foreground">, {pageTypeLabel(p.type)?.toLowerCase()}</span>}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DesignNote id={item.id} />

      {d && (
        <section aria-labelledby="home-page" className="flex flex-col gap-5">
          <h2 id="home-page" className={HEADING}>
            Full home page
          </h2>
          <div className="mx-auto w-full max-w-6xl overflow-hidden rounded-md bg-muted">
            <Image src={d.full} alt={`The full home page of ${item.name}, captured from the live site.`} width={1280} height={d.fullHeight} unoptimized className="h-auto w-full" />
          </div>
        </section>
      )}

      {/* Last on the page and often absent, so nothing waits for it and it needs no placeholder. */}
      <Suspense>
        <SimilarSites id={item.id} inPanel={inPanel} />
      </Suspense>
    </>
  );
}
