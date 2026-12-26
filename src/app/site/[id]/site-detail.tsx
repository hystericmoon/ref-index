import { ExternalLink, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cache, Suspense } from "react";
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
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
            {PLATFORM_LABEL[item.platform] ?? item.platform}
            {item.url && <> · {hostOf(item.url)}</>}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance break-words sm:text-5xl">{item.name}</h1>
          <div className="flex flex-wrap items-center gap-1.5 text-[13px] sm:text-xs">
            {item.staffPick && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 font-medium text-accent-foreground">
                <Sparkles className="size-3" aria-hidden="true" /> Staff pick
              </span>
            )}
            {labels.map((l) =>
              l.slug ? (
                <Link
                  key={l.label}
                  href={`/collections/${l.slug}`}
                  prefetch={false}
                  // The pill stays small; the invisible edge around it makes a 44px touch target.
                  className="relative rounded-full border px-2.5 py-1 text-muted-foreground before:absolute before:-inset-x-0.5 before:-inset-y-2 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {l.label}
                </Link>
              ) : (
                <span key={l.label} className="rounded-full border px-2.5 py-1 text-muted-foreground">
                  {l.label}
                </span>
              ),
            )}
          </div>
        </div>
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Visit site <ExternalLink className="size-4" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </header>

      {d && d.pages.length > 0 && (
        <section aria-labelledby="inner-pages" className="flex flex-col gap-3">
          <h2 id="inner-pages" className="text-lg font-semibold tracking-tight">
            Inner pages
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.pages.map((p, i) => (
              <li key={p.imageUrl} className="flex min-w-0 flex-col gap-2">
                <a href={p.url} target="_blank" rel="noopener" className="group flex flex-col gap-2">
                  <span className="block aspect-[16/10] overflow-hidden rounded-2xl border bg-muted">
                    {/* The first picture is the largest thing on the first screen, so it loads right away. */}
                    <Image
                      src={p.imageUrl}
                      alt=""
                      width={1280}
                      height={800}
                      unoptimized
                      loading={i === 0 ? "eager" : "lazy"}
                      fetchPriority={i === 0 ? "high" : "auto"}
                      className="size-full object-cover object-top"
                    />
                  </span>
                  {/* relative: the sr-only text inside is absolutely placed and must be clipped here, or phones scroll sideways. */}
                  <span className="relative truncate px-1 text-sm font-medium group-hover:underline">
                    {p.title || hostOf(p.url)}
                    {p.type && <span className="font-normal text-muted-foreground"> · {pageTypeLabel(p.type)}</span>}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DesignNote id={item.id} />
      <SiteLook id={item.id} />

      <section aria-labelledby="home-page" className="flex flex-col gap-3">
        <h2 id="home-page" className="text-lg font-semibold tracking-tight">
          {d ? "Full home page" : "Home page"}
        </h2>
        {d ? (
          <div className="w-full max-w-5xl overflow-hidden rounded-2xl border bg-muted">
            <Image
              src={d.full}
              alt={`The full home page of ${item.name}, captured from the live site.`}
              width={1280}
              height={d.fullHeight}
              unoptimized
              className="h-auto w-full"
            />
          </div>
        ) : item.thumbUrl ? (
          <>
            <div className="w-full max-w-5xl overflow-hidden rounded-2xl border bg-muted">
              <Image
                src={item.thumbUrl}
                alt={item.thumbIsShareImage ? `The share image ${item.name} publishes for link previews.` : `The top of ${item.name}'s home page.`}
                width={1280}
                height={800}
                unoptimized
                className="h-auto w-full"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              {item.thumbIsShareImage
                ? "This is the site's own share image, not a screenshot: the site blocks capture scripts."
                : "Full-page and inner-page captures are made for Top picks."}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No capture of this site yet.</p>
        )}
      </section>

      {/* Last on the page and often absent, so nothing waits for it and it needs no placeholder. */}
      <Suspense>
        <SimilarSites id={item.id} inPanel={inPanel} />
      </Suspense>
    </>
  );
}
