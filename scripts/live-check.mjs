// Live check for the nightly promotion (scripts/promote-nightly.mjs): does this address still show the site we
// listed? Kept apart so it can be run on any site without promoting anything.

const DEV_HOSTS = /(\.myshopify\.(com|dev)|\.o2\.myshopify\.dev|\.vercel\.app|\.netlify\.app|\.pages\.dev|\.workers\.dev|\.herokuapp\.com|\.github\.io|\.webflow\.io|\.framer\.(website|app)|\.squarespace\.com|\.wixsite\.com)$/i;
// App store listings are not websites (Blackbox, 2026-12-03).
const STORE_HOSTS = /(^|\.)(apps\.apple\.com|itunes\.apple\.com|play\.google\.com|chromewebstore\.google\.com)$/i;
const BAD_TITLE = /for sale|coming soon|under construction|parked|this domain|account suspended|404|not found|(19|20)\d\d\s*[-–—]\s*(19|20)\d\d/i;
const bare = (host) => host.toLowerCase().replace(/^www\./, "");
const root = (host) => bare(host).split(".").slice(-2).join(".");

// Hijacked domains, mostly gambling spam (10X HUB and Moderne, 2026-12-17). \p{L} edges instead of \b, because \b
// finds "cialis" inside the French "spécialisé". HEAD words reject in the title or description; BODY words are
// ones a normal site never uses, and need three hits.
const word = (list, flags) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${list})(?![\\p{L}\\p{N}])`, flags);
const SPAM_WORDS = "gacor|togel|slot ?88|slots? (?:online|indosat|deposit|terpercaya)|situs (?:slot|judi|toto)|judi online|maxwin|sbobet|rtp live|pragmatic play|deposit pulsa|bandar (?:togel|bola|slot)|poker online|online casino|casino online|1xbet|bahis|nhà cái|cá cược|viagra|cialis";
const SPAM_CJK = "オンラインカジノ|娱乐城|博彩|赌场|카지노|토토사이트|바카라";
const SPAM_HEAD = new RegExp(`${word(`${SPAM_WORDS}|casino|sportsbook|porn|escorts?`, "iu").source}|${SPAM_CJK}`, "iu");
const SPAM_BODY = new RegExp(`${word(SPAM_WORDS, "giu").source}|${SPAM_CJK}`, "giu");
// Parked or expired domains often have an empty title (Rasa, Xavier Cussó), so look in the page source.
const PARKED = /location(?:\.href)?\s*=\s*["']\/lander["']|sedoparking|parkingcrew|lander\.parity\.domains|afternic\.com\/forsale/i;
// Looser wording a real article can also use, so it only counts on a page with little text.
const PARKED_TEXT = /parked (?:free|domain)|domain (?:registration )?(?:has )?expired|domain(?: name)? (?:is|may be) (?:for sale|available for purchase)|buy this domain|premium domain/i;
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

// Returns the reason a page looks hijacked or parked, or null.
export function badPage(html, title) {
  const metas = html.match(/<meta[^>]+>/gi) ?? [];
  const description = metas.filter((m) => /(?:name|property)=["']?(?:og:|twitter:)?(?:description|title)\b/i.test(m)).map((m) => m.match(/content=(["'])([\s\S]*?)\1/i)?.[2] ?? "").join(" ");
  const head = decode(`${title} ${description}`).match(SPAM_HEAD);
  if (head) return `spam word "${head[0]}" in title or description`;
  const body = decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "));
  const hits = body.match(SPAM_BODY) ?? [];
  if (hits.length >= 3) return `spam words in page (${[...new Set(hits.map((h) => h.toLowerCase()))].slice(0, 3).join(", ")})`;
  const short = body.replace(/\s+/g, " ").length < 3000;
  const parked = html.slice(0, 60_000).match(PARKED) ?? (short ? `${title} ${body}`.match(PARKED_TEXT) : null);
  return parked ? `parked page ("${parked[0].slice(0, 40)}")` : null;
}

// Returns null when the site passes, or the reason it failed. Still the same site: the final address stays on
// the stored domain, is not a dev/preview host, the title is not a parked, archived or error page, and the page is not spam or parked.
export async function check(c) {
  try {
    const res = await fetch(c.url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(10_000), headers: { "user-agent": "Mozilla/5.0 (compatible; link-check)" } });
    // A bot wall (403, 429) still means the site exists; gone or broken does not.
    if (!(res.status < 400 || res.status === 403 || res.status === 429)) return `status ${res.status}`;
    const finalHost = new URL(res.url).hostname;
    if (STORE_HOSTS.test(finalHost) || STORE_HOSTS.test(new URL(c.url).hostname)) return `app store page ${bare(finalHost)}`;
    if (DEV_HOSTS.test(finalHost)) return `dev host ${bare(finalHost)}`;
    if (root(finalHost) !== root(new URL(c.url).hostname)) return `left domain (${bare(finalHost)})`;
    if (res.status < 400) {
      const html = await res.text();
      const title = (html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "").trim();
      if (BAD_TITLE.test(title)) return `bad title "${title.slice(0, 50)}"`;
      return badPage(html, title);
    }
    return null;
  } catch {
    return "no answer";
  }
}
