import Link from "next/link";
import type { SimilarSite } from "@/lib/db/showcase";
import { hostOf } from "@/lib/utils";

/** A site's picture, name and address, linking to its page (which opens as a panel over the current one). */
export function SiteCard({ site: s, alt = "", eager = false, scroll, replace }: { site: SimilarSite; alt?: string; eager?: boolean; scroll?: boolean; replace?: boolean }) {
  return (
    <Link href={`/site/${s.id}`} prefetch={false} scroll={scroll} replace={replace} className="group flex flex-col gap-2.5 focus-visible:outline-none">
      <span className="relative block aspect-[16/10] overflow-hidden rounded-2xl border bg-muted group-focus-visible:ring-[3px] group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background">
        {s.thumbSmallUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={s.thumbSmallUrl}
            alt={alt}
            width={720}
            height={450}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="size-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <span aria-hidden="true" className="dot-grid flex size-full items-center justify-center p-3 text-center font-semibold tracking-tight text-balance break-words text-muted-foreground">
            {s.name}
          </span>
        )}
        {s.thumbSmallUrl && s.thumbIsShareImage && (
          <span aria-hidden="true" className="absolute bottom-2 left-2 rounded-full border bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground">
            Share image
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-1 px-1">
        <span className="truncate font-semibold tracking-tight group-hover:underline">{s.name}</span>
        <span className="truncate font-mono text-[13px] text-muted-foreground sm:text-xs">{s.url ? hostOf(s.url) : "No live address"}</span>
      </span>
    </Link>
  );
}
