import type { Metadata } from "next";
import Link from "next/link";
import { AGENT_LINKS, SITE_NAME } from "@/lib/brand";
import { COLLECTIONS, COLLECTION_GROUPS } from "@/lib/collections";

const title = "Website design collections";
const description = "Well-designed websites grouped by colour, style and type of site: purple, dark mode, minimalist, SaaS, portfolios and more. Free to browse.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/collections", types: AGENT_LINKS },
  openGraph: { type: "website", siteName: SITE_NAME, title, description, url: "/collections" },
};

export default function CollectionsPage() {
  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-10 px-4 pt-4 pb-24 sm:px-6 sm:pt-10 lg:px-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.035em] text-balance sm:text-5xl">{title}</h1>
        <p className="max-w-[60ch] text-pretty text-muted-foreground sm:text-lg">Pick a colour, a style or a type of site to see good examples together.</p>
      </header>
      {COLLECTION_GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`group-${g.id}`} className="flex flex-col gap-3">
          <h2 id={`group-${g.id}`} className="text-lg font-semibold tracking-tight">
            {g.label}
          </h2>
          <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {COLLECTIONS.filter((c) => c.group === g.id).map((c) => (
              <li key={c.slug}>
                <Link href={`/collections/${c.slug}`} prefetch={false} className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline focus-visible:outline-2">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
