import Link from "next/link";
import { HeroDecor } from "@/components/hero-decor";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/brand";
import { CATEGORY_IDS } from "@/lib/categories";
import { parseStyles } from "@/lib/styles";
import { SHOWCASE_KINDS, SHOWCASE_VIEWS, THUMBS, THUMBS_SMALL, type ShowcaseKind, type ShowcaseView } from "@/lib/db/showcase";
import { cachedDirectoryCounts, cachedShowcasePage } from "@/lib/db/showcase-cache";
import { Directory } from "./directory";

/** The HTML carries one screenful of top picks; search and paging go through /showcase.json. */
const FIRST_SCREEN = 60;

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Filters live in the URL, so a shared link or the Back button shows the same results.
  const params = await searchParams;
  const one = (k: string) => (typeof params[k] === "string" ? params[k] : "");
  const kind: ShowcaseKind = SHOWCASE_KINDS.includes(one("kind") as ShowcaseKind) ? (one("kind") as ShowcaseKind) : "website";
  const filters = {
    kind,
    q: one("q").slice(0, 100),
    styles: parseStyles(one("style")),
    // Tools have no staff picks yet, so they always show everything.
    view: kind === "tools" ? ("all" as const) : SHOWCASE_VIEWS.includes(one("view") as ShowcaseView) ? (one("view") as ShowcaseView) : "top",
    category: CATEGORY_IDS.has(one("category")) ? one("category") : "",
  };
  // Galleries aren't credited on the public site, so their names and counts aren't shown here.
  const [showcase, counts] = await Promise.all([
    cachedShowcasePage({ ...filters, limit: FIRST_SCREEN }),
    cachedDirectoryCounts(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-10 px-4 pb-24 sm:px-6 lg:px-10">
      {/* The first cards' pictures come from Cloudflare Pages: open that connection while the HTML streams (React moves it into <head>). */}
      <link rel="preconnect" href={THUMBS_SMALL} />
      <link rel="preconnect" href={THUMBS} />
      <header className="relative isolate flex flex-col items-center gap-5 pt-14 pb-2 text-center sm:py-20">
        <HeroDecor />
        <p className="rounded-full border bg-card/80 px-3 py-1 font-mono text-xs text-muted-foreground backdrop-blur">
          <b className="font-medium text-foreground">{counts.website.viewCounts.all.toLocaleString("en-US")}</b> sites · <b className="font-medium text-foreground">{counts.tools.viewCounts.all.toLocaleString("en-US")}</b> UI libraries and tools · free
        </p>
        <h1 className="max-w-[16ch] text-4xl font-semibold tracking-[-0.035em] text-balance sm:text-6xl">{SITE_TAGLINE}</h1>
        <p className="max-w-[56ch] text-balance text-muted-foreground sm:text-lg">
          {SITE_NAME} collects well-designed sites from around the web, keeps the ones worth your time, and lets
          you search all of them at once. No paywall, no sign-up to browse.
        </p>
      </header>
      <p className="px-4 text-sm sm:px-6 lg:px-10">
        <Link href="/pages" className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline">
          Browse by page type: pricing, about, case studies and more →
        </Link>
      </p>
      {/* Plain text for AI agents that open the site: how to search without scraping the gallery. */}
      <details className="mx-4 max-w-3xl rounded-lg border bg-card/50 px-4 py-3 text-sm sm:mx-6 lg:mx-10">
        <summary className="min-h-11 cursor-pointer py-2 font-medium">For AI agents: find references for a project</summary>
        <div className="flex flex-col gap-2 pb-2 text-muted-foreground">
          <p>
            {SITE_NAME} is free to read by script or agent. To pick the best-suited designs for a project:
          </p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              Search: <code>https://ref-index.vercel.app/showcase.json?q=dark+minimal&amp;style=dark,minimal&amp;category=portfolio&amp;view=all</code>{" "}
              (JSON, 120 per page; parameters q, style, category, medium, view, kind=website|tools, offset).
            </li>
            <li>
              Read the design note of the best 3 to 5 matches: <code>https://ref-index.vercel.app/site/{"{id}"}.md</code> (palette, type, layout, motion).
            </li>
            <li>Look at the screenshots linked from each result, then link back to the site&apos;s own URL when you cite it.</li>
          </ol>
          <p>
            Full instructions, tag lists and every endpoint: <a className="underline underline-offset-4" href="/llms.txt">/llms.txt</a>.
          </p>
        </div>
      </details>
      <Directory
        showcase={showcase.items}
        counts={counts}
        initialFilters={filters}
        initialTotal={showcase.total}
      />
    </main>
  );
}
