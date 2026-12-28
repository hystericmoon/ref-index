/** The site's name and lines, in one place so a rename is a one-line change. */
export const SITE_NAME = "Openrefs";
export const SITE_TAGLINE = "Good websites, all in one place. Free.";
export const SITE_URL = "https://openrefs.hahostudio.id";
export const CONTACT_EMAIL = "mail@hahostudio.id";
/** Tells search engines the site's name and who publishes it. Shown on the home page only. */
export const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  publisher: { "@type": "Organization", name: "Haho Studio", url: "https://hahostudio.id/" },
};
/** Hints for AI agents and crawlers: where the machine-readable versions live. A page that sets its own `alternates` must repeat them. */
export const AGENT_LINKS = {
  "text/plain": [{ url: "/llms.txt", title: "Instructions for AI agents" }],
  "application/json": [{ url: "/showcase.json", title: "Search API" }],
};
export const SITE_DESCRIPTION =
  "Thousands of well-designed websites and apps, curated into one free, searchable collection of design references. No paywall.";
