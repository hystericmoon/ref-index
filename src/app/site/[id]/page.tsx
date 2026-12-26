import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AGENT_LINKS, SITE_NAME } from "@/lib/brand";
import { cachedSiteLook } from "@/lib/db/showcase-cache";
import { hostOf } from "@/lib/utils";
import { BackLink } from "./back-link";
import { SiteDetail, loadSite } from "./site-detail";

// Built on first visit and cached for 10 minutes, like the data behind it (the header reads no cookies).
export const revalidate = 600;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const item = await loadSite((await params).id);
  if (!item) return {};
  const look = await cachedSiteLook(item.id).catch(() => null);
  const what = item.platform === "web" || item.platform === "3d" ? "website design" : "app design";
  const title = `${item.name} ${what}`;
  // "Drop website design (drop.com): background white; accents black, yellow; keyboard on a desk. Screenshot and similar sites."
  const seen = look && [look.background && `background ${look.background}`, look.accents && `accents ${look.accents}`, look.picture].filter(Boolean).join("; ");
  const pages = item.details?.pages.length ?? 0;
  const shows = pages ? `Full home page, ${pages} inner ${pages === 1 ? "page" : "pages"} and similar sites.` : "Screenshot and similar sites.";
  const description = `${title}${item.url ? ` (${hostOf(item.url)})` : ""}${seen ? `: ${seen}` : ""}. ${shows}`;
  const path = `/site/${item.id}`;
  return {
    title,
    description,
    alternates: { canonical: path, types: AGENT_LINKS },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: path, images: item.thumbUrl ? [item.thumbUrl] : undefined },
  };
}

/** The detail page on its own: opened from a shared link, a reload, or a new tab. From the list it opens as a panel instead. */
export default async function SitePage({ params }: { params: Promise<{ id: string }> }) {
  const item = await loadSite((await params).id);
  if (!item) notFound();

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
      <BackLink />
      <SiteDetail item={item} />
    </main>
  );
}
