import { cachedSiteLook } from "@/lib/db/showcase-cache";

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What the site's first screen looks like, in words. Left out when there is no description. */
export async function SiteLook({ id }: { id: string }) {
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
    <section aria-label="How it looks" className="flex w-full flex-col gap-2">
      <dl className="flex flex-col gap-3 text-base sm:text-lg">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[15px] text-muted-foreground">{label}</dt>
            <dd>{sentence(value)}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">Described by AI from the screenshot; some details may be off.</p>
    </section>
  );
}
