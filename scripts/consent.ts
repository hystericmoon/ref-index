// Keeps cookie and consent banners out of captures without answering them: nothing is accepted or
// declined. blockConsent() stops the common consent platforms from loading, so most banners never
// appear; hideBanners() then removes what's left on screen: known banner boxes plus any fixed box
// that talks about cookies, newsletter and offer pop-ups, and the dimmed backdrop and scroll lock
// some of them add.
// Used by capture-showcase.ts and capture-details.ts.

import type { BrowserContext, Page } from "playwright";

// Consent platforms served from their own hosts.
const CONSENT_HOSTS =
  /(^|\.)(cookielaw\.org|onetrust\.com|cookiebot\.(com|eu)|usercentrics\.(eu|com)|didomi\.io|privacy-mgmt\.com|consensu\.org|cmp\.quantcast\.com|trustarc\.com|truste\.com|iubenda\.com|termly\.io|osano\.com|cookieyes\.com|consentmanager\.net|cookie-script\.com|cookiefirst\.com|axept\.io|cookiehub\.(net|eu)|cookieinformation\.com|civiccomputing\.com|termsfeed\.com|enzuzo\.com|cookiepro\.com|consentmo\.com|transcend-cdn\.com|cdn\.transcend\.io|pandectes\.io|termageddon\.com|secureprivacy\.ai|cookie-consent\.app)$/i;
// Consent plugins served from the site itself (WordPress, Shopify, Webflow and open-source banners).
const CONSENT_PATHS =
  /(cookie-law-info|cookie-notice|complianz|gdpr-cookie-compliance|cookieyes|real-cookie-banner|borlabs-cookie|moove_gdpr|cookie-consent|cookieconsent|privacy-banner|tarteaucitron|klaro|cookie-banner)/i;

export async function blockConsent(context: BrowserContext): Promise<void> {
  await context.route(
    (url) => CONSENT_HOSTS.test(url.hostname) || CONSENT_PATHS.test(url.pathname),
    (route) => route.abort("blockedbyclient"),
  );
}

const BANNER_SELECTORS = [
  "#onetrust-banner-sdk", "#onetrust-consent-sdk", "#CybotCookiebotDialog", "#usercentrics-root", "#usercentrics-cmp-ui",
  ".cc-window", ".cc-banner", "#cc-main", ".cookie-banner", ".cookie-consent", ".cookie-notice", "#cookie-banner",
  "#cookie-notice", "#cookie-law-info-bar", ".cky-consent-container", "#didomi-host", ".qc-cmp2-container",
  "#truste-consent-track", "#cmplz-cookiebanner-container", ".cmplz-cookiebanner", "#moove_gdpr_cookie_info_bar",
  ".sqs-cookie-banner-v2", "#shopify-pc__banner", "[fs-cc='banner']", "#termly-code-snippet-support",
  ".osano-cm-window", "#iubenda-cs-banner", "#BorlabsCookieBox", "#tarteaucitronRoot", ".klaro",
  "[aria-label*='cookie' i][role='dialog']", "[aria-label*='consent' i][role='dialog']",
  "[class*='CookieBanner']", "[class*='cookie-banner']", "[id*='cookie-consent']", "[id*='cookie-banner']",
].join(",");

export type Box = { x: number; y: number; width: number; height: number };

/**
 * Removes cookie banners from the page. Returns where each one sat on screen (CSS pixels), so a run
 * can tell which captures had one and leave that area out when comparing pictures. With remove
 * false it only finds them (to spot old captures that show one).
 */
export async function hideBanners(page: Page, remove = true): Promise<Box[]> {
  return page
    .evaluate(
      ({ selectors, remove }) => {
        // Cookie talk plus a way to answer it; "cookie cutter" or a bakery's cookie menu isn't enough.
        const words = /\b(cookies|cookie (policy|settings|preferences|notice|consent)|consent|gdpr|ccpa|privacy (settings|preferences|choices)|tracking technologies)\b/i;
        const answer =
          /\b(accept|agree|allow|reject|decline|deny|refus|got it|okay|ok\b|understand|preferences|settings|customi[sz]e|manage|continue|close|akzept|ablehn|einverstanden|acept|rechaz|accett|rifiut|aceit|recus|weiger|personnalis|paramètres|einstellungen)/i;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const onScreen = (el: Element) => {
          const s = getComputedStyle(el);
          if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
          const r = el.getBoundingClientRect();
          return r.width > 40 && r.height > 20 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw;
        };
        const found = new Set<Element>();
        for (const el of document.querySelectorAll(selectors)) if (onScreen(el)) found.add(el);
        // Any fixed box about cookies with a button or link to answer it. Page-sized wrappers
        // (smooth-scroll containers) carry the whole page's text, so long text rules a box out.
        for (const el of document.body?.querySelectorAll("*") ?? []) {
          const s = getComputedStyle(el);
          if (s.position !== "fixed" || [...found].some((f) => f.contains(el) || el.contains(f))) continue;
          const text = (el as HTMLElement).innerText ?? "";
          const consentFrame = [...el.querySelectorAll("iframe")].some((f) => /consent|cookie|privacy-mgmt|trustarc|sp_message/i.test(f.src + f.id + f.title));
          if (!consentFrame && (text.length > 1500 || !words.test(text) || !answer.test(text) || !el.querySelector("button, a, [role='button']"))) continue;
          if (onScreen(el)) found.add(el);
        }
        // Newsletter and offer pop-ups: a fixed box (not a header or a slim promo bar) that asks for
        // an email or can be closed, and talks about signing up or a deal.
        const promo = /\b(newsletter|subscribe|sign up|signup|join (us|our|the)|stay (in the loop|updated|in touch)|\d+\s?% off|discount|free shipping|months? free|special offer|don.t miss|inscri|abonn|anmelden|rabatt|descuento|sconto)\b|скидк|подпис|рассылк/i;
        const close = "[aria-label*='close' i], [aria-label*='dismiss' i], [class*='close' i], [data-dismiss], button[title*='close' i]";
        for (const el of document.body?.querySelectorAll("*") ?? []) {
          const s = getComputedStyle(el);
          if (s.position !== "fixed" || el.closest("header, nav") || [...found].some((f) => f.contains(el) || el.contains(f))) continue;
          const text = (el as HTMLElement).innerText ?? "";
          if (text.length > 600 || !promo.test(text) || !el.querySelector(`input[type='email'], ${close}`)) continue;
          if (el.getBoundingClientRect().height > 120 && onScreen(el)) found.add(el);
        }
        const boxes = [...found].map((el) => {
          const r = el.getBoundingClientRect();
          const x = Math.max(0, r.left), y = Math.max(0, r.top);
          return { x, y, width: Math.min(vw, r.right) - x, height: Math.min(vh, r.bottom) - y };
        });
        if (!found.size || !remove) return boxes;
        for (const el of found) el.remove();
        // The dimmed backdrop some banners add: a plain, see-through fixed layer over most of the screen.
        for (const el of document.body.querySelectorAll("*")) {
          const s = getComputedStyle(el);
          if (s.position !== "fixed" || (el as HTMLElement).innerText?.trim() || el.querySelector("canvas, video, img, svg, iframe")) continue;
          const r = el.getBoundingClientRect();
          const alpha = Number(s.backgroundColor.match(/rgba\(.*,\s*([\d.]+)\)/)?.[1] ?? 1);
          if (r.width * r.height > vw * vh * 0.5 && s.backgroundImage === "none" && alpha > 0.05 && alpha < 0.95) el.remove();
        }
        // And the scroll lock some add, so full-page captures still see the whole page.
        for (const el of [document.documentElement, document.body]) {
          if (/cookie|consent|cmp|gdpr|no-?scroll|modal-open|overflow-hidden/i.test(el.className) || el.style.overflow === "hidden") {
            el.style.setProperty("overflow", "visible", "important");
          }
        }
        return boxes;
      },
      { selectors: BANNER_SELECTORS, remove },
    )
    .catch(() => []);
}

/**
 * The stronger version, for pages already known to show a pop-up (capture-showcase.ts --popups):
 * removes dialogs, region pickers, age and terms notices, offers and app prompts of any wording, also
 * inside shadow roots and frames, with their backdrops. It only takes them off the page; nothing is
 * clicked, accepted or confirmed. It can remove real content on other pages, so look at the results.
 */
export async function hidePopups(page: Page): Promise<number> {
  return page
    .evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const everything: Element[] = [];
      const walk = (root: ParentNode) => {
        for (const el of root.querySelectorAll("*")) {
          everything.push(el);
          if (el.shadowRoot) walk(el.shadowRoot);
        }
      };
      walk(document);
      // Draws its banner in a closed shadow root, so there's no box or text to go by.
      document.querySelector("#transcend-consent-manager")?.remove();
      const named = /modal|pop-?up|dialog|lightbox|overlay|cookie|consent|gdpr|newsletter|klaviyo|age-?(gate|check|verif)|gate\b|geo|region|country|locali[sz]|location-|welcome|disclaimer|splash|intercom|crisp|drift|chat|notification|toast|announcement|interstitial|smart-?banner/i;
      const talk = /\b(cookies?|consent|privacy|gdpr|newsletter|subscribe|sign up|\d+\s?% off|\$\d+ off|free shipping|region|country|location|shipping (to|destination)|browsing from|shopping in|legal age|years old|over (18|21)|are you|terms of (service|use)|evästeet|continue to|we use)\b/i;
      const page = document.body.innerText.length;
      const gone: Element[] = [];
      for (const el of everything) {
        if (el === document.documentElement || el === document.body || gone.some((g) => g.contains(el))) continue;
        const s = getComputedStyle(el);
        if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 60 || r.height < 24 || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
        const dialog = el.matches("dialog[open], [role='dialog'], [role='alertdialog'], [aria-modal='true']");
        const floats = s.position === "fixed" || (s.position === "absolute" && Number(s.zIndex) >= 10) || (s.position === "sticky" && r.top > vh / 2);
        if (!dialog && !floats) continue;
        if (el.matches("header, nav, main") || el.querySelector("main, header nav")) continue;
        // A country list's options aren't text on screen, but innerText counts them.
        const options = [...el.querySelectorAll("select")].reduce((n, list) => n + list.innerText.length, 0);
        const whole = ((el as HTMLElement).innerText ?? "").trim();
        const text = options ? whole.slice(0, 200) : whole;
        // Page wrappers hold most of the page's text; a box that long isn't a pop-up.
        if (text.length > 2500 || (text.length > 400 && text.length > page * 0.8 && r.height > vh * 1.5)) continue;
        const name = `${el.id} ${typeof el.className === "string" ? el.className : ""} ${el.tagName}`;
        const frame = s.position === "fixed" && (el.tagName === "IFRAME" || Boolean(el.querySelector("iframe")));
        // A plain see-through layer over most of the screen: a pop-up's backdrop.
        const alpha = Number(s.backgroundColor.match(/(?:rgba\(.*,|\/)\s*([\d.]+)\)/)?.[1] ?? 1) * Number(s.opacity);
        const backdrop = s.position === "fixed" && !text && r.width * r.height > vw * vh * 0.5 && !el.querySelector("canvas, video, img, svg") &&
          !el.matches("canvas, video, img, svg") && ((alpha > 0.05 && alpha < 0.95) || (s.backdropFilter && s.backdropFilter !== "none"));
        // Slim bars at the top (menus, announcements) are part of the design.
        const topBar = r.top <= 5 && r.height < 120 && r.width > vw * 0.8;
        if (dialog || backdrop || frame || (!topBar && text && (named.test(name) || talk.test(text)))) gone.push(el);
      }
      for (const el of gone) (el as HTMLElement).remove();
      if (gone.length) {
        for (const el of [document.documentElement, document.body]) el.style.setProperty("overflow", "visible", "important");
        // Pages often blur or dim themselves behind a pop-up.
        for (const el of document.querySelectorAll("body, body > *, main")) {
          if (/blur|brightness/.test(getComputedStyle(el).filter)) (el as HTMLElement).style.setProperty("filter", "none", "important");
        }
      }
      return gone.length;
    })
    .catch(() => 0);
}
