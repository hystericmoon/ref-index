"use client";

import Link from "next/link";
import type { SimilarSite } from "@/lib/db/showcase";
import { shapeProps } from "@/lib/shapes";
import { rememberTile } from "@/lib/tile-origin";
import { hostOf } from "@/lib/utils";

/** A site as a half-open shape with its name and address below, linking to its page (which opens as a panel over the current one). */
export function SiteCard({ site: s, index = 0, alt = "", eager = false, scroll, replace }: { site: SimilarSite; index?: number; alt?: string; eager?: boolean; scroll?: boolean; replace?: boolean }) {
  return (
    <Link href={`/site/${s.id}`} prefetch={false} scroll={scroll} replace={replace} onClick={(e) => rememberTile(e.currentTarget)} className="group flex flex-col gap-2.5 rounded-lg">
      <span className="shape shape-solo block aspect-[16/10]" {...shapeProps(index)}>
        <span className="shape-face">
          <span className="shape-slit">
            {s.thumbSmallUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.thumbSmallUrl} alt={alt} width={720} height={450} loading={eager ? "eager" : "lazy"} decoding="async" />
            ) : (
              <span aria-hidden="true" className="shape-name">
                {s.name}
              </span>
            )}
          </span>
        </span>
      </span>
      <span className="flex min-w-0 flex-col px-1">
        <span className="truncate text-lg font-bold group-hover:underline">{s.name}</span>
        <span className="truncate text-[15px] text-muted-foreground">{s.url ? hostOf(s.url) : "No live address"}</span>
      </span>
    </Link>
  );
}
