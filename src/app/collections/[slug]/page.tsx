import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteCard } from "@/components/site-card";
import { AGENT_LINKS, SITE_NAME } from "@/lib/brand";
import { COLLECTIONS, COLLECTION_GROUPS, findCollection, type Collection } from "@/lib/collections";
import { THUMBS_SMALL } from "@/lib/db/showcase";
import { cachedCollection } from "@/lib/db/showcase-cache";

/** Enough to be useful on one page; the directory has the rest. */
const SHOWN = 48;

// Built on first visit and cached for 10 minutes, like the site pages.
export const revalidate = 600;
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

/** The same sites in the directory, where search and filters work on them. */
function directoryHref({ source }: Collection) {
  if ("category" in source) return `/?view=all&category=${source.category}`;
  if ("style" in source) return `/?view=all&style=${source.style}`;
  return `/?view=all&q=${source.background[0]}+background`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = findCollection((await params).slug);
  if (!collection) return {};
  const { sites } = await cachedCollection(collection.slug, SHOWN);
  const title = `${collection.title}: design inspiration`;
  const path = `/collections/${collection.slug}`;
  const cover = sites[0]?.thumbUrl;
  return {
    title,
    description: collection.intro,
    alternates: { canonical: path, types: AGENT_LINKS },
    openGraph: { type: "website", siteName: SITE_NAME, title, description: collection.intro, url: path, images: cover ? [cover] : undefined },
    twitter: { card: "summary_large_image", title, description: collection.intro, images: cover ? [cover] : undefined },
  };
}

export default async function CollectionPage({ params }: Props) {
  const collection = findCollection((await params).slug);
  if (!collection) notFound();
  const { sites, total } = await cachedCollection(collection.slug, SHOWN);
  const group = COLLECTION_GROUPS.find((g) => g.id === collection.group);
  const others = COLLECTIONS.filter((c) => c.group === collection.group && c.slug !== collection.slug);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-8 px-4 pb-24 sm:px-6 lg:px-10">
      <link rel="preconnect" href={THUMBS_SMALL} />
      <header className="flex flex-col gap-2 sm:pt-4">
        <Link href="/collections" className="inline-flex min-h-11 w-fit items-center text-sm font-medium text-muted-foreground hover:text-foreground">
          All collections
        </Link>
        <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.035em] text-balance sm:text-5xl">{collection.title}</h1>
        <p className="max-w-[60ch] text-pretty text-muted-foreground sm:text-lg">{collection.intro}</p>
      </header>

      <section aria-labelledby="sites" className="flex flex-col gap-4">
        <h2 id="sites" className="text-sm font-medium text-muted-foreground">
          {total > sites.length ? `Showing ${sites.length} of ${total.toLocaleString("en-US")} sites, staff picks first` : `${total} sites, staff picks first`}
        </h2>
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sites.map((s, i) => (
            <li key={s.id} className="min-w-0">
              <SiteCard site={s} scroll={false} eager={i < 4} alt={`${s.name} home page${s.look?.picture ? `: ${s.look.picture}` : ""}`} />
            </li>
          ))}
        </ul>
        <Link
          href={directoryHref(collection)}
          prefetch={false}
          className="mt-4 inline-flex min-h-11 w-fit items-center self-center rounded-full border bg-card px-5 text-sm font-semibold hover:border-ring/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Search and filter these sites
        </Link>
      </section>

      <nav aria-labelledby="more" className="flex flex-col gap-3">
        <h2 id="more" className="text-lg font-semibold tracking-tight">
          More {group?.label.toLowerCase()}
        </h2>
        <ul className="flex flex-wrap gap-1.5">
          {others.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/collections/${c.slug}`}
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-full border bg-card px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9"
              >
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
