// Writes SQL that adds or replaces showcase_descriptions rows from scripts/describe-sites.ipynb.
// Input: { "<item id>": ["<JSON description>", "<lettering>", "<lettering, asked in reverse order>"] }.
// Ids no longer in showcase_items are skipped. Unreadable descriptions are listed and left out.
//
// Run:  node scripts/site-descriptions-sql.ts descriptions.json tmp/descriptions
//       then load each tmp/descriptions-<n>.sql: .\node_modules\.bin\supabase db query --linked -f <file>

import { readFileSync, writeFileSync } from "node:fs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PER_FILE = 1300; // the database API refuses files much over 1 MB

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("Pass the JSON file to read and the start of the SQL file names to write");

/** Search words for each lettering style worth storing. Plain sans-serif is left out: the model says it too often. */
const LETTERING: Record<string, string> = {
  serif: "serif lettering font headline typography",
  "slab serif": "slab serif lettering font headline typography",
  monospace: "monospace typewriter lettering font headline typography",
  pixel: "pixel lettering font headline typography",
  blackletter: "blackletter gothic lettering font headline typography",
  "script or handwritten": "script handwritten lettering font headline typography",
  "decorative or custom": "decorative display lettering font headline typography",
};

const ALSO: [RegExp, string][] = [
  [/\bgr[ae]y/, "gray grey"],
  [/\b(smartphone|iphone|mobile)/, "phone"],
  [/\bbicycl/, "bike"],
  [/\b(airplane|aircraft)/, "plane"],
  [/\bautomobile|\bsedan|\bsuv\b/, "car"],
  [/\b(man|woman|men|women|girl|boy|child|children)\b/, "person people"],
  [/\bnavy\b/, "blue"],
  [/\b(off-white|ivory)\b/, "white cream"],
  [/\billustrat|\bcartoon/, "illustration drawing"],
];

function text(value: unknown): string {
  const s = Array.isArray(value) ? value.filter((v) => typeof v === "string").join(", ") : typeof value === "string" ? value : "";
  return /^(none|null|n\/a|no image)\.?$/i.test(s.trim()) ? "" : s.replace(/\s+/g, " ").trim().slice(0, 300);
}

/** Words true of nearly every site: searching "navigation" or "button" would match hundreds. */
const EVERYWHERE = /\b(top |bottom |header |main )?(navigation|nav|menu)( bars?| items| menu)?\b|\bcall[- ]to[- ]action\b|\b(text|buttons?|headline|header|title|tagline|logo|content|section)s?\b/gi;

const data = JSON.parse(readFileSync(input, "utf8")) as Record<string, [string, string, string]>;
const rows: string[] = [];
const unreadable: string[] = [];
const quote = (s: string) => `'${s.replaceAll("'", "''")}'`;
for (const [id, [raw, first, second]] of Object.entries(data)) {
  if (!UUID.test(id)) throw new Error(`Bad id ${JSON.stringify(id)}`);
  let d: Record<string, unknown>;
  try {
    d = JSON.parse(raw.replace(/^```(json)?|```$/g, "").trim());
  } catch {
    unreadable.push(id);
    continue;
  }
  const fields = [text(d.background), text(d.accents), text(d.image), text(d.layout).replace(EVERYWHERE, " ").replace(/\s+/g, " ").trim(), text(d.mood), first === second ? (LETTERING[first] ?? "") : ""];
  const all = fields.join(" ").toLowerCase();
  fields.push(ALSO.filter(([re]) => re.test(all)).map(([, words]) => words).join(" "));
  rows.push(`(${[id, ...fields].map(quote).join(",")})`);
}

const files: string[] = [];
for (let i = 0; i < rows.length; i += PER_FILE) {
  const file = `${output}-${files.length + 1}.sql`;
  writeFileSync(
    file,
    `insert into public.showcase_descriptions (item_id, background, accents, picture, layout, mood, lettering, also)
select v.id::uuid, v.a, v.b, v.c, v.d, v.e, v.f, v.g from (values
${rows.slice(i, i + PER_FILE).join(",\n")}
) as v(id, a, b, c, d, e, f, g)
where exists (select 1 from public.showcase_items i where i.id = v.id::uuid)
on conflict (item_id) do update set background = excluded.background, accents = excluded.accents, picture = excluded.picture,
  layout = excluded.layout, mood = excluded.mood, lettering = excluded.lettering, also = excluded.also;
`,
  );
  files.push(file);
}
console.log(`${rows.length} descriptions in ${files.join(", ")}; unreadable: ${unreadable.length}`, unreadable);
