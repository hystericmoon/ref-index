import type { Metadata } from "next";
import Link from "next/link";
import { AGENT_LINKS, SITE_NAME } from "@/lib/brand";
import { COLLECTIONS, COLLECTION_GROUPS, type Collection } from "@/lib/collections";

const SWATCH: Record<string, string> = { black: "#8a8a8a", blue: "#4d7dff", purple: "#a06bff", green: "#2fc46b", pink: "#ff8fc4", orange: "#ff9126", yellow: "#ffd91f", red: "#ff3b30", beige: "#ead9bd", gradient: "linear-gradient(#ff5436, #b79bff)" };
const PALETTE = ["var(--lime)", "var(--lilac)", "var(--tomato)"];
/** What shows through a collection's slit: its own colour, or one of ours. */
const slitOf = (c: Collection) => ("background" in c.source ? SWATCH[c.source.background[0]] : PALETTE[c.slug.length % 3]);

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
    <main className="flex w-full flex-1 flex-col gap-14 px-3 pt-4 pb-12 sm:px-5 sm:pt-8">
      <header className="flex flex-col gap-4">
        <h1 className="shout max-w-[16ch] text-[2.75rem] sm:text-7xl lg:text-8xl">{title}</h1>
        <p className="max-w-[60ch] text-lg text-pretty sm:text-xl">Pick a colour, a style or a type of site to see good examples together.</p>
      </header>
      {COLLECTION_GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`group-${g.id}`} className="flex flex-col gap-5">
          <h2 id={`group-${g.id}`} className="shout text-3xl sm:text-5xl">
            {g.label}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {COLLECTIONS.filter((c) => c.group === g.id).map((c) => (
              <li key={c.slug}>
                <Link href={`/collections/${c.slug}`} prefetch={false} className="group inline-flex min-h-14 items-center gap-3 rounded-full bg-card py-2 pr-6 pl-2.5 text-lg font-bold text-card-foreground transition-[background-color,color,padding] duration-300 ease-snap hover:bg-foreground hover:pr-9 hover:text-background motion-reduce:transition-none sm:text-xl">
                  <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-ink">
                    <span className="h-5 w-1.5 rounded-full transition-[width,height] duration-300 ease-snap group-hover:h-6 group-hover:w-6 motion-reduce:transition-none" style={{ background: slitOf(c) }} />
                  </span>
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
