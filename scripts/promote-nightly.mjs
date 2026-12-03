// Nightly promotion: makes a few more hidden websites public as the lighter tier (screenshot, categories,
// style tags if any; no design note). Costs no tokens. Settings: scripts/promote.config.json
// (enabled = the pause switch, dailyCap per run, totalCap for all nightly batches together).
// Checks per site: not editor-hidden, no AI flag, live address, real screenshot (not a share image),
// website kind, not only from Three.js or Apple Design Awards, has a category, and the address still answers
// as the same site (stays on its domain, not a dev/preview host, no parked/for-sale/archive title).
// Best first: staff picks, then most galleries, then the tight galleries.
// Each run is tagged unhide_batch = '<date>-nightly'. Reverse one with:
//   update public.showcase_items set status = 'hidden' where unhide_batch = '<date>-nightly';
// Run: node scripts/promote-nightly.mjs   (daily-captures.sh runs it). Log: tmp/promote.log
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const config = JSON.parse(readFileSync(new URL("./promote.config.json", import.meta.url), "utf8"));
const log = (line) => {
  mkdirSync("tmp", { recursive: true });
  const text = `${new Date().toISOString()} ${line}`;
  console.log(text);
  appendFileSync("tmp/promote.log", text + "\n");
};
if (!config.enabled) {
  log("paused (enabled is false in scripts/promote.config.json)");
  process.exit(0);
}

function query(sql) {
  mkdirSync("tmp", { recursive: true });
  writeFileSync("tmp/promote.sql", sql);
  const cli = join(process.cwd(), "node_modules", ".bin", process.platform === "win32" ? "supabase.cmd" : "supabase");
  // -o json is required: without it the CLI prints a text table unless it detects an AI agent, so the
  // scheduled and CI runs got a table and failed (2026-11-30 to 12-03). Agent runs wrap rows as {rows: [...]}.
  const r = spawnSync(`"${cli}" db query --linked -o json -f tmp/promote.sql`, { shell: true, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr || r.stdout);
  const out = r.stdout.trim();
  const start = out.search(/[[{]/);
  if (start < 0) throw new Error(`no JSON in query output:\n${out.slice(0, 500)}`);
  const parsed = JSON.parse(out.slice(start));
  return Array.isArray(parsed) ? parsed : parsed.rows;
}

const batch = `${new Date().toISOString().slice(0, 10)}-nightly`;
const [{ n: promoted }] = query(`select count(*)::int n from public.showcase_items where unhide_batch like '%-nightly' and status = 'listed'`);
const room = Math.min(config.dailyCap, config.totalCap - promoted);
if (room <= 0) {
  log(`stopped: ${promoted} nightly sites already live (totalCap ${config.totalCap})`);
  process.exit(0);
}
const [{ n: today }] = query(`select count(*)::int n from public.showcase_items where unhide_batch = '${batch}'`);
const want = room - today;
if (want <= 0) {
  log(`already ran today (${today} promoted)`);
  process.exit(0);
}

// Ask for extra candidates, since some will fail the live check.
const candidates = query(`
  select i.id, i.name, i.url, i.categories
  from public.showcase_items i
  where i.status = 'hidden' and i.kind = 'website' and i.reviewed_at is null and i.ai_flag is null
    and i.url is not null and i.thumb_path is not null and not i.thumb_is_share_image
    and exists (select 1 from public.showcase_features f where f.item_id = i.id and f.gallery not in ('Three.js', 'Apple Design Awards'))
  order by i.staff_pick desc, i.gallery_count desc,
    (select count(*) from public.showcase_features f where f.item_id = i.id and f.gallery in ('Godly', 'SiteInspire', 'Minimal Gallery', 'Httpster', 'Land-book')) desc,
    i.first_seen desc, i.id
  limit ${want * 6}
`);

const DEV_HOSTS = /(\.myshopify\.(com|dev)|\.o2\.myshopify\.dev|\.vercel\.app|\.netlify\.app|\.pages\.dev|\.workers\.dev|\.herokuapp\.com|\.github\.io|\.webflow\.io|\.framer\.(website|app)|\.squarespace\.com|\.wixsite\.com)$/i;
// App store listings are not websites (Blackbox, 2026-12-03).
const STORE_HOSTS = /(^|\.)(apps\.apple\.com|itunes\.apple\.com|play\.google\.com|chromewebstore\.google\.com)$/i;
const BAD_TITLE = /for sale|coming soon|under construction|parked|this domain|account suspended|404|not found|(19|20)\d\d\s*[-–—]\s*(19|20)\d\d/i;
const bare = (host) => host.toLowerCase().replace(/^www\./, "");
const root = (host) => bare(host).split(".").slice(-2).join(".");

// Returns null when the site passes, or the reason it failed. Still the same site: the final address stays on
// the stored domain, is not a dev/preview host, and the title is not a parked, archived or error page.
async function check(c) {
  try {
    const res = await fetch(c.url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(10_000), headers: { "user-agent": "Mozilla/5.0 (compatible; link-check)" } });
    // A bot wall (403, 429) still means the site exists; gone or broken does not.
    if (!(res.status < 400 || res.status === 403 || res.status === 429)) return `status ${res.status}`;
    const finalHost = new URL(res.url).hostname;
    if (STORE_HOSTS.test(finalHost) || STORE_HOSTS.test(new URL(c.url).hostname)) return `app store page ${bare(finalHost)}`;
    if (DEV_HOSTS.test(finalHost)) return `dev host ${bare(finalHost)}`;
    if (root(finalHost) !== root(new URL(c.url).hostname)) return `left domain (${bare(finalHost)})`;
    if (res.status < 400) {
      const title = ((await res.text()).match(/<title[^>]*>([^<]*)/i)?.[1] ?? "").trim();
      if (BAD_TITLE.test(title)) return `bad title "${title.slice(0, 50)}"`;
    }
    return null;
  } catch {
    return "no answer";
  }
}

const ok = [];
const rejected = [];
for (const c of candidates) {
  if (ok.length >= want) break;
  if (!Array.isArray(c.categories) || c.categories.length === 0) { rejected.push(`${c.name}: no categories`); continue; }
  const why = await check(c);
  if (why) rejected.push(`${c.name}: ${why}`);
  else ok.push(c.id);
}
const failed = rejected.length;
for (const r of rejected) log(`skipped ${r}`);
if (ok.length) {
  query(`update public.showcase_items set status = 'listed', unhide_batch = '${batch}' where id in (${ok.map((id) => `'${id}'`).join(",")}) and status = 'hidden'`);
  const clear = spawnSync("node --env-file=.env.local scripts/clear-cache.ts", { shell: true, encoding: "utf8" });
  log(`promoted ${ok.length} (batch ${batch}); ${failed} failed the live check; cache ${clear.status === 0 ? "cleared" : "NOT cleared"}`);
} else {
  log(`nothing promoted; ${candidates.length} candidates, ${failed} failed the live check`);
}
