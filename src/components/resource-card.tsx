import type { Resource } from "@/lib/resources";
import { hostOf } from "@/lib/utils";

/** One resource as a single link out: the words first, a small picture beside them. */
export function ResourceCard({ resource: r }: { resource: Resource }) {
  return (
    <a href={r.url} target="_blank" rel="noopener noreferrer" className="group flex h-full items-start gap-3 rounded-lg bg-card p-4 text-card-foreground">
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-xl font-bold break-words underline-offset-4 group-hover:underline">{r.name}</span>
        <span className="text-[15px] text-pretty">{r.note}</span>
        <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="min-w-0 break-all">{hostOf(r.url)}</span>
          {r.free && <span className="rounded-full bg-primary px-2.5 py-0.5 font-bold text-primary-foreground">Free</span>}
        </span>
        <span className="sr-only">(opens in a new tab)</span>
      </span>
      {r.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/resources/${r.image}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" className="aspect-[16/10] w-28 shrink-0 rounded-md bg-secondary object-cover" />
      ) : (
        <span aria-hidden="true" className="shout grid aspect-[16/10] w-28 shrink-0 place-items-center rounded-md bg-secondary text-3xl">
          {r.name.charAt(0).toUpperCase()}
        </span>
      )}
    </a>
  );
}
