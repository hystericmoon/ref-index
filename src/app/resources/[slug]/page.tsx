import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResourceGroups } from "@/components/resource-groups";
import { AGENT_LINKS, SITE_NAME } from "@/lib/brand";
import { RESOURCE_CATEGORIES, findResourceCategory, resourcesIn } from "@/lib/resources";

// Written by hand, so all of them are built ahead of time.
export const dynamicParams = false;
export function generateStaticParams() {
  return RESOURCE_CATEGORIES.map((c) => ({ slug: c.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = findResourceCategory((await params).slug);
  if (!category) return {};
  const { title, intro: description } = category;
  const path = `/resources/${category.slug}`;
  return {
    title,
    description,
    alternates: { canonical: path, types: AGENT_LINKS },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: path },
  };
}

export default async function ResourceCategoryPage({ params }: Props) {
  const category = findResourceCategory((await params).slug);
  if (!category) notFound();
  const entries = resourcesIn(category);
  const groups = category.groups.map((g) => ({ ...g, items: entries.filter((r) => r.group === g.id) }));
  const others = RESOURCE_CATEGORIES.filter((c) => c.slug !== category.slug);

  return (
    <main data-ground="tools" className="flex w-full flex-1 flex-col gap-10 px-3 pb-12 sm:px-5">
      <header className="flex flex-col gap-4">
        <Link href="/resources" className="inline-flex min-h-11 w-fit items-center font-bold underline-offset-4 hover:underline">
          All resources
        </Link>
        <h1 className="shout max-w-[16ch] text-[2.75rem] sm:text-7xl lg:text-8xl">{category.title}</h1>
        <p className="max-w-[60ch] text-lg text-pretty sm:text-xl">{category.intro}</p>
        {category.slug === "ui-kits" && (
          <Link href="/?kind=tools" prefetch={false} className="inline-flex min-h-12 w-fit items-center rounded-full bg-primary px-6 font-bold text-primary-foreground">
            Search all UI libraries
          </Link>
        )}
      </header>

      <ResourceGroups groups={groups} />

      <nav aria-labelledby="more" className="flex flex-col gap-3">
        <h2 id="more" className="shout text-3xl sm:text-5xl">
          More resources
        </h2>
        <ul className="flex flex-wrap gap-1.5">
          {others.map((c) => (
            <li key={c.slug}>
              <Link href={`/resources/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-card px-4 text-[15px] font-medium text-card-foreground transition-colors duration-200 hover:bg-foreground hover:text-background motion-reduce:transition-none">
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
