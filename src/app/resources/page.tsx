import type { Metadata } from "next";
import Link from "next/link";
import { BrowseSwitch } from "@/components/browse-switch";
import { AGENT_LINKS, SITE_NAME } from "@/lib/brand";
import { RESOURCE_CATEGORIES, resourcesIn } from "@/lib/resources";

const title = "Design resources";
const description = "Sites that help you design: inspiration galleries, UI kits, icons and fonts, illustrations, gradients and design tools.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/resources", types: AGENT_LINKS },
  openGraph: { type: "website", siteName: SITE_NAME, title, description, url: "/resources" },
};

export default function ResourcesPage() {
  return (
    <main data-ground="tools" className="flex w-full flex-1 flex-col gap-10 px-3 pt-4 pb-12 sm:px-5 sm:pt-8">
      <BrowseSwitch current="resources" />
      <header className="flex flex-col gap-4">
        <h1 className="shout max-w-[16ch] text-[2.75rem] sm:text-7xl lg:text-8xl">{title}</h1>
        <p className="max-w-[60ch] text-lg text-pretty sm:text-xl">Sites that help you design, sorted by what you need them for.</p>
      </header>
      <ul className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {RESOURCE_CATEGORIES.map((c) => {
          const count = resourcesIn(c).length;
          return (
            <li key={c.slug} className="min-w-0">
              <Link href={`/resources/${c.slug}`} className="group flex h-full flex-col gap-3 rounded-lg bg-card p-6 text-card-foreground">
                <h2 className="shout text-3xl underline-offset-4 group-hover:underline sm:text-4xl">{c.title}</h2>
                <p className="text-pretty">{c.intro}</p>
                <p className="mt-auto pt-2 font-bold">
                  {count} {count === 1 ? "site" : "sites"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
