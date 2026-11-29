// Link inventory for sites with no captured inner pages. Read-only: for each site it opens the home
// page headless in agent-browser (own session, never the user's Chrome), reads the link list
// (`snapshot -i -u`), and fetches /sitemap.xml over plain HTTP. No clicks, form fills or logins.
// Pages with a bot check or error status are logged and skipped, never worked around.
//
// Run:  node scripts/inventory-links.mjs --in tmp/ho-causes.json --out tmp/inventory [--workers 3] [--limit N]
// Writes <out>/results.ndjson (one line per site; a rerun skips sites already done) and prints a table.

import { execFile } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const input = arg("in", "tmp/ho-causes.json");
const out = arg("out", "tmp/inventory");
const workers = Number(arg("workers", "3"));
const limit = Number(arg("limit", "1000"));
mkdirSync(out, { recursive: true });
const resultsFile = join(out, "results.ndjson");

const SKIP = /blocked/i;
const sites = JSON.parse(readFileSync(input, "utf8")).filter((s) => !SKIP.test(s.cause)).slice(0, limit);
const done = new Set(
  existsSync(resultsFile) ? readFileSync(resultsFile, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : [],
);
const queue = sites.filter((s) => !done.has(s.id));

// Call the native binary directly (no shell). Override with AGENT_BROWSER_BIN.
const winBin = process.env.APPDATA ? join(process.env.APPDATA, "npm", "node_modules", "agent-browser", "bin", "agent-browser-win32-x64.exe") : "";
const BIN = process.env.AGENT_BROWSER_BIN ?? (winBin && existsSync(winBin) ? winBin : "agent-browser");

const run = (session, args, timeout = 60000) =>
  new Promise((resolve) => {
    execFile(BIN, ["--session", session, ...args], { timeout, maxBuffer: 8e6, windowsHide: true }, (err, stdout, stderr) =>
      resolve({ ok: !err, stdout: String(stdout ?? ""), stderr: String(stderr ?? "") }),
    );
  });

const host = (u) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

// Page kinds worth a design reference; legal is listed but low value.
const KINDS = [
  ["pricing", /\/(pricing|plans?|price)(\/|$|\?)/i],
  ["signup", /\/(sign-?up|register|get-?started|join|trial|demo|book|login|log-in|sign-?in)(\/|$|\?)/i],
  ["contact", /\/(contact|contacts|hello|get-in-touch|reach|talk)(\/|$|\?)/i],
  ["form", /\/(form|apply|application|careers?|jobs?|quote|subscribe|newsletter)(\/|$|\?)/i],
  ["product", /\/(product|products|features?|solutions?|platform|services?|work|projects?|case-stud(y|ies)|portfolio|shop|store|cart|collections?)(\/|$|\?)/i],
  ["content", /\/(blog|articles?|insights?|news|journal|stories|story|docs|documentation|guide|resources)(\/|$|\?)/i],
  ["about", /\/(about|team|studio|company|agency|manifesto)(\/|$|\?)/i],
  ["legal", /\/(privacy|terms|legal|cookies?|imprint|impressum|mentions)(\/|$|\?)/i],
];
const kindOf = (url) => {
  let path;
  try {
    const u = new URL(url);
    path = u.pathname + u.search;
  } catch {
    return null;
  }
  if (path === "/" || path === "") return null;
  for (const [k, re] of KINDS) if (re.test(path)) return k;
  return "other";
};

async function sitemapUrls(origin) {
  try {
    const res = await fetch(origin + "/sitemap.xml", { signal: AbortSignal.timeout(10000), redirect: "follow", headers: { "user-agent": "ref-index-inventory" } });
    if (!res.ok) return [];
    const text = await res.text();
    if (!/<urlset|<sitemapindex/i.test(text)) return [];
    return [...text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]).filter((u) => !/\.xml(\?|$)/i.test(u)).slice(0, 400);
  } catch {
    return [];
  }
}

let n = 0;
async function worker(w) {
  while (queue.length) {
    const s = queue.shift();
    const session = `inv${w}`;
    const rec = { id: s.id, url: s.url, ok: false };
    try {
      const opened = await run(session, ["open", s.url], 60000);
      const openText = opened.stdout + opened.stderr;
      if (!opened.ok || /ERR_|net::|status (4|5)\d\d|timed out/i.test(openText)) {
        rec.reason = "open failed: " + openText.replace(/\s+/g, " ").slice(0, 120);
      } else {
        await run(session, ["wait", "1500"], 20000);
        const snap = await run(session, ["snapshot", "-i", "-u"], 60000);
        const title = (openText.match(/✓\s*(.+)/) ?? [])[1] ?? "";
        const urls = [...snap.stdout.matchAll(/link\s+"[^"]*"\s+\[[^\]]*?url=([^\],\s]+)[^\]]*\]/g)].map((m) => m[1]);
        const origin = new URL(s.url).origin;
        const h = host(s.url);
        const same = [...new Set(urls.filter((u) => host(u) === h).map((u) => u.split("#")[0]))];
        const map = await sitemapUrls(origin);
        const sameMap = [...new Set(map.filter((u) => host(u) === h))];
        const classify = (list) => {
          const by = {};
          for (const u of list) {
            const k = kindOf(u);
            if (k) (by[k] ??= []).push(u);
          }
          return by;
        };
        rec.ok = true;
        rec.title = title.slice(0, 80);
        rec.linkCount = urls.length;
        rec.internalLinks = same.length;
        rec.sitemapCount = sameMap.length;
        rec.fromLinks = classify(same);
        rec.fromSitemap = classify(sameMap.slice(0, 400));
        if (/just a moment|attention required|are you a robot|captcha|access denied/i.test(title)) {
          rec.ok = false;
          rec.reason = "bot check: " + title.slice(0, 60);
        }
      }
    } catch (e) {
      rec.reason = "error: " + String(e).slice(0, 100);
    } finally {
      await run(session, ["close"], 20000);
    }
    appendFileSync(resultsFile, JSON.stringify(rec) + "\n");
    n++;
    console.log(`${n}/${sites.length - done.size} ${rec.ok ? "ok " : "-- "} ${s.url} ${rec.ok ? `links ${rec.internalLinks}, sitemap ${rec.sitemapCount}` : rec.reason}`);
  }
}

await Promise.all(Array.from({ length: workers }, (_, i) => worker(i + 1)));
console.log("done");
