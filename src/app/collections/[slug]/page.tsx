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
    <main className="flex w-full flex-1 flex-col gap-10 px-3 pb-12 sm:px-5">
      <link rel="preconnect" href={THUMBS_SMALL} />
      <header className="flex flex-col gap-4">
        <Link href="/collections" className="inline-flex min-h-11 w-fit items-center font-bold underline-offset-4 hover:underline">
          All collections
        </Link>
        <h1 className="shout max-w-[16ch] text-[2.75rem] sm:text-7xl lg:text-8xl">{collection.title}</h1>
        <p className="max-w-[60ch] text-lg text-pretty sm:text-xl">{collection.intro}</p>
      </header>

      <section aria-labelledby="sites" className="flex flex-col gap-4">
        <h2 id="sites" className="text-base font-medium">
          {total > sites.length ? `Showing ${sites.length} of ${total.toLocaleString("en-US")} sites, staff picks first` : `${total} sites, staff picks first`}
        </h2>
        <ul className="grid gap-x-2.5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sites.map((s, i) => (
            <li key={s.id} className="min-w-0">
              <SiteCard site={s} index={i} scroll={false} eager={i < 4} alt={`${s.name} home page${s.look?.picture ? `: ${s.look.picture}` : ""}`} />
            </li>
          ))}
        </ul>
        <Link
          href={directoryHref(collection)}
          prefetch={false}
          className="slit mt-6 inline-flex min-h-16 w-fit items-center self-center rounded-full bg-primary px-8 text-lg font-bold text-primary-foreground"
        >
          Search and filter these sites
        </Link>
      </section>

      <nav aria-labelledby="more" className="flex flex-col gap-3">
        <h2 id="more" className="shout text-3xl sm:text-5xl">
          More {group?.label.toLowerCase()}
        </h2>
        <ul className="flex flex-wrap gap-1.5">
          {others.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/collections/${c.slug}`}
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-full bg-card px-4 text-[15px] font-medium text-card-foreground transition-colors duration-200 hover:bg-foreground hover:text-background"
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
