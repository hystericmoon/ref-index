import { cachedSiteLook } from "@/lib/db/showcase-cache";
import { loadNote } from "./design-note";

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What the site's first screen looks like, in words. Left out when there is no description, or when a design note already says more. */
export async function SiteLook({ id }: { id: string }) {
  if (await loadNote(id)) return null;
  const look = await cachedSiteLook(id).catch((error) => {
    console.error("Site description failed to load", error);
    return null;
  });
  if (!look) return null;
  const facts = [
    ["Background", look.background],
    ["Accent colours", look.accents],
    ["Main picture", look.picture],
    ["Lettering", look.lettering],
    ["Mood", look.mood],
  ].filter(([, value]) => value);
  if (!facts.length) return null;
  return (
    <section aria-labelledby="look" className="flex max-w-3xl flex-col gap-3">
      <h2 id="look" className="text-lg font-semibold tracking-tight">
        How it looks
      </h2>
      <dl className="flex flex-col gap-2 text-sm leading-6">
        {facts.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[8rem_1fr] gap-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd>{sentence(value)}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">Described by AI from the screenshot; some details may be off.</p>
    </section>
  );
}
