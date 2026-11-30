# Progress log

Newest entry at the bottom. Each session adds 3–5 lines: what shipped, decisions
made, open issues. Keep entries short; this file is read at the start of every session.

## Decisions so far
- Stack: Next.js + TypeScript, Tailwind + shadcn/ui, Supabase (Postgres, Auth, Storage), Vercel.
- Storage starts in Supabase Storage; move images to Cloudflare R2 if download costs grow.
- The directory links out only. The 21 sites' homepages are the only images captured from them.
- Prototype of the directory: single-page artifact "Ref Index" (October 2026).

## Log
### Session 0 · Scaffold (2026-10-27)
- Next.js 16.4 (App Router, Turbopack) + React 19 + TS strict, Tailwind 4, ESLint flat config,
  `typecheck` script. Fonts: Bricolage Grotesque (display), IBM Plex Sans/Mono via next/font.
- shadcn configured by hand (components.json, tokens in globals.css carrying the prototype's
  green palette, `cn` util); next-themes light/dark/system with a toggle.
- Supabase helpers in src/lib/supabase (browser + server, publishable key). Supabase CLI is a
  dev dependency; hosted project only. Session-refresh proxy deferred to Session 2.
- shadcn components added from shadcn's GitHub source (new-york-v4): button, input, dialog,
  dropdown-menu, sheet, sonner, command, toggle-group, toggle, badge, skeleton. Deps: radix-ui,
  cmdk, sonner. ThemeToggle now uses Button (44px target). Add more later with
  `pnpm dlx shadcn@latest add <name>` on a machine with normal network access.
- Deployed: https://ref-index.vercel.app (Vercel Hobby, functions in sin1 via vercel.json;
  every push to main deploys). Supabase project ref `kolzsxfgqodulzteocnd` (Singapore).
  Auth Site URL = production URL; redirect allow list = production/** and localhost:3000/**.
- Vercel env vars set (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  Config type, all environments) and production redeployed. Nothing reads them until
  Session 2, which is the first real check that they're correct.
- Commits must use the GitHub-linked email (96169814+hystericmoon@users.noreply.github.com)
  or Vercel blocks the deploy.

### Session 1 · Database schema and seed (2026-10-28)
- 5 migrations pushed to the hosted project: tables + FKs + indexes (pg_trgm on tag labels and
  app names), `screens.search_vector` kept current by triggers (app name A, tag labels B,
  synonyms C, notes D; config `english`), RLS, taxonomy seed (5 facets, 49 tags with synonyms),
  21 sources from docs/sources.json. Advisors: no issues.
- Decisions: `apps` has an `owner_id` (apps are private like screens). Reference data is seeded
  in migrations, not seed.sql. Facets/tags/sources are read-only via the API. Trigger functions
  live in a `private` schema the Data API doesn't expose.
- RLS test `supabase/tests/rls_screens.sql` (one transaction, rolled back) passes: B can't read,
  edit, delete or tag A's rows; anon can't query screens. Run with
  `.\node_modules\.bin\supabase db query --linked -f supabase/tests/rls_screens.sql`.
- Types in src/lib/db/types.ts (`supabase gen types typescript --linked --schema public`), typed
  helpers per table in src/lib/db, Supabase clients typed with `Database`.
- `listScreens({ tagIds })` matches any tag (two queries); Session 6 should replace it with an RPC
  for all-tags filtering plus search.
- Follow-ups: the Supabase project is in Tokyo (ap-northeast-1), not Singapore as Session 0 noted,
  so Vercel functions moved from sin1 to hnd1. The build allowlist moved from package.json's
  `pnpm` field (ignored by pnpm 11+) to pnpm-workspace.yaml (`allowBuilds`, plus
  `onlyBuiltDependencies` for Vercel's pnpm 10). `pnpm <script>` fails pnpm's release-age check on
  lucide-react 1.62.0 until about 2026-10-28 06:10 UTC; until then run bins from node_modules/.bin.

### Session 2 · Auth (2026-10-28)
- Email magic link + Google via Supabase Auth (PKCE): /sign-in (server actions, inline errors),
  /auth/callback exchanges the code, `next` is limited to same-site paths. `src/proxy.ts` refreshes
  the session and sends signed-out visitors on /library/* to /sign-in?next=…
- Site header in the root layout: theme toggle + account menu (email, Library, Sign out) or a
  Sign in link. /library shows an empty state with an Upload CTA (/library/upload is Session 3).
  Fixed a Session 0 hydration mismatch: the theme toggle's label no longer depends on the theme.
- Checked locally: redirects, email validation, bad-link error, open-redirect guard, Google hand-off.
  Checked on production: Google sign-in → /library, and sign-out. Not yet checked: a real
  magic-link sign-in (same callback as Google).
- Google OAuth client (Google Cloud) is in Testing mode: only listed test users can sign in with
  Google. Publishing needs a home page, /privacy and /terms (not built). Supabase's built-in email
  sender is rate-limited; add custom SMTP before inviting collaborators.

### Session 3 · Upload pipeline (2026-10-28)
- Private `screens` bucket (10 MB, PNG/JPG/WebP) with owner-only policies on `<uid>/…` folders;
  the RLS test also checks B can't list or upload into A's folder.
- /library/upload: pick or create an app (name + platform), optional flow (existing or new), drag
  and drop or pick files, per-file progress, Retry resumes at the failed step, Remove.
- Decisions: the browser uploads originals straight to Storage by XHR (progress events; Vercel caps
  request bodies at 4.5 MB). The `processScreen` server action then reads the original back,
  gets size with sharp (EXIF-rotated), writes `<id>.thumb.webp` (480px wide) and inserts the row
  with the browser-made id, so retries are idempotent. Native selects instead of shadcn Select.
- Checked: build, RLS test, sharp processing in a script (PNG/JPG/WebP, rotation, no enlarging,
  fake image rejected), signed-out redirect, one real upload on production (row, original, thumbnail).
  Not yet checked: 10 images in one go. /library shows an Upload button and a note until Session 4.

### Session 4 · Library grid (2026-10-28)
- /library: masonry of thumbnails (signed URLs from the private bucket, 1 h), boxes sized from the
  stored width/height, lazy images, infinite scroll (40 per page, server action, sentinel 1200px
  ahead), skeletons (route loading.tsx and while fetching), empty state with Upload. Cards link to
  /library/screens/[id] (viewer is Session 7) and show the app name on hover/focus.
- Decisions: shortest-column placement computed for 2, 3 and 4 columns, with CSS picking one by
  breakpoint, so appending a page never moves cards and there's no JS measuring. Cursor is
  captured_at|id, so screens with the same timestamp aren't skipped (checked against PostgREST).
- Checked: build, lint, typecheck, cursor filter. Not yet checked: 200 seeded screens scrolling, and
  how the grid looks with real screens (needs a signed-in browser).

### Session 5 · Tagging UI (2026-10-28)
- TagPicker (src/components/tag-picker.tsx): shadcn Command in a Popover, grouped by facet, filters
  on label and synonyms, tri-state checks for bulk edits, "Create “x” in <facet>" when nothing matches.
  Used on the upload form (tags applied to every file, saved by processScreen) and in a Select mode on
  the grid (click/Space toggles, Shift-click selects a range, Select all, sticky toolbar with chips).
- Bulk add/remove is optimistic; on error only that tag is rolled back, with an inline reason.
- Migration 0700: tags.created_by; signed-in users may insert tags (in their own name, no synonyms)
  but not edit or delete them. New tags are shared with everyone. RLS test covers this.
- Checked: build, lint, typecheck, RLS test. Not yet checked: tagging 20 screens by mouse and
  keyboard in a signed-in browser.

### Session 6 · Search and filters (2026-10-28)
- RPC `search_screens` (security invoker, migration 0800): tag filters AND across facets and OR within
  a facet, websearch on search_vector plus trigram word_similarity ≥ 0.5 on app names and tag labels
  for typos, `(captured_at, id)` cursor, tag ids per screen, all in one round trip.
  `screen_tag_counts` feeds the sidebar counts.
- Decision: a platform tag also matches the app's platform, so iOS works without tagging every screen.
- /library: search box, facet sidebar with counts (a sheet below md; zero-count tags hidden), removable
  filter chips, Clear all, a "No screens match" state. The URL holds it all: ?platform=ios&industry=fintech&q=…
- Checked: `supabase/tests/search_perf.sql` on 1,000 seeded screens (rolled back): iOS+fintech+paywall
  matches an independent query, OR within a facet, cursor with ties, typos; slowest query 17.7 ms.
  RLS test still passes. Not yet checked in a signed-in browser. Counts refresh only on reload after tagging.

### Session 7 · Screen viewer and flows (2026-10-28)
- /library/screens/[id]: an intercepting-route modal (`@modal/(.)screens/[id]`) over the grid, a full page on
  direct visits. It has the original image (signed URL), app and platform, editable tags (TagPicker,
  optimistic), notes saved on blur, flows with add and remove. ←/→ walk the grid's current result set
  (an in-memory sequence the grid publishes), or library order on a direct visit; Esc closes; focus
  goes back to the card (`data-screen-id`). The dialog is titled and described for screen readers;
  alt text is app name plus screen types.
- /library/flows lists flows. /library/flows/[id] is a horizontal strip with drag to reorder, plus
  Move earlier and Move later buttons for the keyboard, remove, and add from the app's screens.
  Saves are optimistic (`setFlowScreens`). Opening a step walks the flow's order.
- Checked: build, lint, typecheck. Not yet checked in a signed-in browser (modal behaviour, focus return).

### Session 8 · Directory and site thumbnails (2026-10-28)
- `/` rebuilt from the database, matching the prototype: Showcase tab (search, medium, gallery filter
  with counts, featured-on credits, galleries interleaved, Show more) and a "Search the galleries" tab
  (one search box, suggestions, medium, "Only sites that take a search term", deep links from
  url_template with {q} encoded and {slug} hyphenated, query sites ranked first, "Unconfirmed link").
  View and term are kept in the URL (?view=galleries&q=…). Tabs follow the WAI-ARIA pattern.
- Showcase: migrations 0900/1000 add `showcase_items` and `showcase_features` (public read) and seed 414
  items and 421 credits from docs/showcase.json via `scripts/showcase-sql.mjs`.
- `scripts/capture-sources.ts` (Playwright, 1440×900, saved as 960px WebP) writes to `public/sources/`,
  not Storage, because writing to Storage would need the secret key. It prints SQL; migration 1100
  records 18 thumbnails. Codrops and Land-book served bot checks and Behance rendered blank, so they
  have no thumbnail; the script now skips such pages.
- `scripts/refresh-showcase.ts` prints add-only SQL for review. Dry run: Godly, CSS Design Awards and
  Awwwards readable; Land-book (403), SiteInspire (429) and sometimes Httpster block it. Not applied yet.
- Checked in the browser: both tabs, the deep links for "onboarding" (8 search / 6 tag / 7 browse),
  thumbnails, no console errors. Build, lint and typecheck pass.

### Session 9 · Accessibility, performance, launch (2026-10-28)
- Contrast (WCAG 2.x, computed from the oklch tokens): every text/background pair is ≥ 4.9:1 in both
  themes (lowest: destructive on card, dark, 4.94). Focus-visible outline and reduced motion were
  already global; 44px targets are on all mobile controls.
- Alt text strategy: app name plus screen-type tags ("Revolut, paywall screen") for viewer images and
  as the grid cards' accessible names (`src/lib/screen-alt.ts`). Decorative thumbnails use alt="".
- Metadata: metadataBase, Open Graph and Twitter cards, theme colours, and a generated
  /opengraph-image (1200×630) for the directory.
- Lighthouse 12.8 (mobile, local production build), performance / accessibility / best practices / SEO:
  `/` 90/100/100/100 · `/?view=galleries&q=onboarding` 92/100/100/100 · `/sign-in` 93/100/100/100.
  /library and the viewer need a signed-in session, which Lighthouse can't get, so they weren't measured.
- Home LCP is 3.6 s simulated; the HTML carries all 414 showcase entries. If it slips under 90, paginate
  the showcase on the server.

### Showcase backfill (2026-10-29)
- `scripts/backfill-showcase.ts` read every page each gallery lists (robots.txt honoured, ≥1.5 s per
  site, back-off on 429/503/403) and added 20,374 items through `add_showcase_entries`: the showcase now
  has 20,934 items and 24,199 gallery credits. Progress and SQL chunks are in `tmp/backfill/`.
- `galleries.ts` gained `parseGallery`, live-site links (Godly, CSSDA, Awwwards, LaudableApps, Apple),
  Brutalist Websites and Apple Design Awards readers, a One Page Love "Inspiration only" filter and
  better name cleaning. The weekly refresh still reads page one only, with the same small limits.
- Not backfilled: Land-book (Cloudflare challenge), SiteInspire (429 on every listing page; the feed
  has no pages). Stopped early: CSS Design Awards at page 186 (CAPTCHA), One Page Love at the
  600-page cap (~6,000 of 9,000+), Apple Design Awards before 2020 (403).
- Fixed: showcase search, medium and gallery filters, and paging now run in the database
  (`search_showcase` and `showcase_gallery_counts`, migration 20261029000200, trigram indexes). The
  home page ships 60 entries; `/showcase.json?q=&medium=&gallery=&offset=` serves the rest (edge-cached
  10 min). Checked in the browser: 20,934 total, search, gallery filter, Show more, no errors.
- `showcase-refresh` Edge Function redeployed with JWT verification on. The weekly schedule still needs
  turning on in the dashboard (Integrations → Cron → Edge Function `showcase-refresh`, `0 3 * * 1`).
  The safety check here won't create a recurring job, nor deploy with JWT verification off.
- Known gap: `add_showcase_entries` matches by name when there's no URL, so a few unrelated sites with
  the same generic name may share an item.

## Later
_(ideas and out-of-scope items noted during sessions)_
- Upload: bulk tagging at upload, HEIC, paste from clipboard, removing originals whose processing
  failed for good.


### Showcase refresh: daily instead of weekly (2026-10-29)
- The refresh schedule is now daily at 03:00 UTC (`0 3 * * *`, job `showcase-refresh-daily`) and the
  showcase copy says "refreshed daily". The function's one-run-per-12-hours limit still applies.
- Still needs turning on in the dashboard (Integrations → Cron → Edge Function `showcase-refresh`).

### Showcase screenshots (2026-10-29)
- Each showcase item with a live address gets a 640×400 WebP of the site's first screen (1280×800
  in Chromium), stored in the public `showcase` bucket (`thumb_path`, `thumb_checked_at`). Cards show
  it; items without one show their name as a tile. Items with a screenshot are listed first.
- `scripts/capture-showcase.sh` captures in batches of 400 and publishes each batch; resumable.
  Bot checks, error pages, blank screens and parked or lapsed domains are skipped, not worked around.
  First batch: 222 of 400 captured (old Awwwards entries; many domains have lapsed).
- Later: the daily refresh can't capture (no browser in Edge Functions), so new items need a rerun
  of the script; cookie banners that aren't in the hide list still show in some screenshots.

### Rebrand to Openrefs, restyle, curation (2026-10-29)
- Working name **Openrefs** (`src/lib/brand.ts`; one place to rename). Goal: lots of good website
  references for designers, free, no paywall. `.com` names were all taken; `openrefs.design` looked free.
- Restyle after libraries.dev: neutral charcoal and paper greys, one electric-blue accent, Geist and
  Geist Mono, pill shapes, dark by default, dotted measurement frames behind the hero (wide screens only).
- Effects from libraries.dev's MIT packages: `border-beam` (search box while focused or loading, staff
  pick cards, hero tile), `thinking-orbs` (loading states), `liquid-gooey` (switches: the selection is a
  liquid drop that slides). Beam renders after hydration because the theme is only known in the browser.
- Curation (migration 0500): Top picks (staff picks plus sites featured by 2+ galleries, the default),
  Everything, Archive (screenshot failed: dead, parked or blocking). Editors (`public.editors`, seeded
  with the one account) review at `/curate`: Feature, Keep or Hide, keys F/K/H, Z to undo.
- 13 screenshots were the capturing network's ISP block page ("Situs diblokir"); cleared, and the capture
  now leaves such sites unchecked instead of saving the block page.
- Later: real award dates per gallery (every entry's first_seen is the import day); detail captures of
  each site (full page and sections); recapture network-blocked sites from another network.

## 2026-10-29 · Showcase categories
- 18 categories beside the medium switch: 6 kinds of site (portfolio, agency & studio, SaaS & product,
  e-commerce, editorial, events) and 12 fields (AI, finance, crypto, developer tools, health, food, fashion,
  architecture, travel, music/film/games, education, nonprofit & climate). Ids in `src/lib/categories.ts`.
- Assigned by keywords: `scripts/site-meta.ts` reads each site's own title, description and headings (plain
  HTTP, kept locally only), `scripts/categorize-showcase.ts` scores them plus gallery tags and writes SQL.
  At most 1 kind + 2 fields per site; editor-reviewed sites are never overwritten.
- Chip counts follow the selected view. Later: let editors fix categories in `/curate`; non-English sites
  match less often.
- Editors set categories in `/curate` (Edit under each card; saves on each tap). Hand-set categories are
  marked `categories_set_at` and no script overwrites them.
- `scripts/ai-categorize.ts`: sorts the ~10,500 sites the keywords missed with Claude (screenshot + page
  text) through the Batches API; `submit`, then `collect` writes SQL. Needs `ANTHROPIC_API_KEY` in
  `.env.local` (added by the owner, never read by the assistant). Not run yet.
- AI pass now checks every live site (Haiku 5.5 by default), replaces keyword categories unless hand-set,
  and flags screenshots that look broken or low quality into a "Flagged by AI" queue in `/curate`.
  Flags never hide anything by themselves.
- Editors see Feature / Hide / category tools under each homepage card. The public showcase JSON is
  edge-cached 10 minutes, so a hidden site can linger that long for other visitors.
- Sorting without the API: Haiku helpers in a Claude session sorted 5,357 sites from page text
  (4,025 got categories; text shared by several names or hosts, and gambling spam, were left out).
  10,839 of 15,751 live sites are sorted. A second pass from screenshots is scheduled.
- 101 sites whose domains are parked, erroring, "coming soon", spam or a redirect to another site
  were flagged and hidden.
- Detail pages at `/site/[id]`: the card picture opens them; the name still opens the live site.
  `scripts/capture-details.sh` captures the full home page (up to 8 screens) and up to 3 inner
  pages at 960px for Top picks only (~1,800), to stay inside the free 1 GB storage. Parked or
  taken-over domains found while capturing are flagged. Later: captures for every site if storage allows.
- Fixed wrong addresses: when a One Page Love, Httpster or Minimal Gallery page had no live link
  (the site is gone), resolve-showcase-urls.ts fell back to a generic "Launch website" match and took
  the first site from the page's related list. 3,347 entries got a neighbour's address (meetmappy,
  joshpuckett, angelo.so…); they're reset to no address and sit in the Archive. Galleries with their
  own pattern no longer use the generic fallback.
- Screenshot sorting in-session: 92% of live sites with a screenshot now have a category.
- One showcase view: removed the "Search the galleries" tab and the Web / 3D / Mobile switch (the
  categories cover it); galleries are credited at the foot. Pages are 100rem wide.
- Merged 616 duplicate entries (same address) into 575, carrying their gallery features over; Top
  picks grew to ~3,200. 73 One Page Love entries whose address was an ad link are archived.
- Looks pass (in-session, Haiku on plan usage): every live screenshot scored 0-4. Score-0 captures
  (loaders, cookie walls, app store pages) are retaken with `capture-showcase.ts --ids … --wait 8000`
  under img/r/ (new paths, since screenshots are cached for a year). Weak ones get a stricter second look
  before anything is hidden.
- `scripts/daily-captures.sh` runs the screenshot and detail captures after the daily refresh; the
  owner registers it in Windows Task Scheduler. Award dates: gallery sitemaps only give edit dates,
  so items keep their import date; new items get the day the refresh first saw them.
- Looks pass done: 364 weak or taken-over sites hidden (both looks agreed; 41 Top picks checked
  by hand, 4 kept), 2,577 bad captures retaken, and 229 retakes that show a gone site (parked, for
  sale, error, closed) moved to the Archive. ~680 sites still show a loader, cookie or age wall even
  with an 8 s wait; they stay live. 10,849 live sites have a screenshot.
- Sharper screenshots: cards are ~290-560 CSS px wide, so on retina laptops and 3x phones the old
  640px, 1x captures were stretched and soft. `capture-showcase.ts` now renders at 2x and saves
  1280px WebP (q72, smartSubsample, ~30 KB vs ~13 KB); `--prefix v2` puts the recapture under
  img/v2/ (new paths, old ones are cached for a year). 10,156 of 10,849 live sites recaptured; the
  693 that failed (mostly the 15 s screenshot timeout at 2x) keep their old screenshot. The 12,256 old
  files of recaptured sites were deleted (owner approved); storage is 684 MB of 1 GB. Later: detail
  captures (960px, q60) are still 1x; recapturing them would cost ~250 MB more.
- Free image hosting prepared: `scripts/cdn-sync.ts` mirrors every image the site uses into cdn/
  (not committed; back it up) and uploads it to two Cloudflare Pages projects, openrefs-thumbs and
  openrefs-details (.pages.dev; free, unlimited traffic, 20,000 files per project, 1-year immutable
  cache). First upload: 11,764 thumbnails, 5,410 detail captures. The site switches when
  NEXT_PUBLIC_THUMBS_URL / NEXT_PUBLIC_DETAILS_URL are set (set locally; production after the v2
  retake ends and a final sync). The daily job now runs the sync. wrangler runs from outside the
  repo (inside it, it fails looking for pnpm); projects were made with classic Pages (`--force`).
- Live site switched to Cloudflare Pages (0c6d424): `.env.production` holds the two public image
  addresses. Final sync after the v2 retake: 11,764 thumbnails, 5,410 detail captures; live cards and
  detail pages checked (all 200). Supabase still stores every image (684 MB); later, captures could
  save straight into cdn/ so the bucket can be emptied.
- v2 retry (`--wait 6000 --shot 45000`, new `--shot` flag; the give-up limit grows with both): 607
  of the 693 failed sites retaken and synced to Cloudflare after each batch. 10,763 live sites are
  sharp now; 86 keep an old 1x screenshot (blank, 403, or too slow even at 45 s). 773 replaced old
  files deleted; storage 696 MB.
- Images no longer stored in Supabase: capture batches go into cdn/ and up to Cloudflare Pages with
  `cdn-sync.ts --add <batch>` before they're recorded (no broken-image gap); a failed upload skips
  recording. The site's fallback is the Pages address. All 17,174 used images checked on Pages. The
  bucket copies (21,761 files, 696 MB) are ready to delete with `bash tmp/empty-showcase-bucket.sh`
  (the owner runs it). cdn/ is now the only copy besides Pages: back it up.
- Homepage audit fixes (impeccable audit, 15/20): the collection switch and gallery filter share
  one row on desktop; the gallery dropdown has its own chevron. Dark-mode buttons use a darker blue
  (white text 4.9:1, was 3.6:1), and blue text links use a new `--link` token. Card name and gallery
  links are 44px tall on phones. The search placeholder is shorter and 16px on phones, and the hero gap is smaller.
  Still open: about 350 Tab stops on a page of cards, the top row of pictures loads lazily, and the
  global reduced-motion rule kills all motion.
- Directory filters (Top picks/Everything/Archive, category, gallery, search) now live in the URL
  and are rendered on the server, so Back, reload and shared links keep them. The detail page's
  "All sites" link steps back when you came from the directory, so the scroll position comes back too.
  Pages loaded with "Load more" are not restored (only the first 60).
- Site detail opens as a panel that slides up over the list (after Awwwards): an intercepting route
  `@modal/(.)site/[id]` with a Radix dialog (`detail-sheet.tsx`). ×, Esc, the backdrop and Back close
  it and leave the list exactly as it was. A direct link or reload still shows the full page;
  the panel's expand button opens that full page. Shared content lives in `site/[id]/site-detail.tsx`.
- Sharp detail re-take done: 1,776 of 1,862 Top picks have 2x detail captures (full page 2048px,
  inner pages 1280px) under img/details/v2/, uploaded to Cloudflare before being recorded. 86 keep
  their old captures (timeouts, blank screens, 402/403). Old detail files pruned from the mirror and
  Pages; cdn/ is 1.1 GB (details 585 MB, thumbs 440 MB) and Supabase storage stays empty. Back up cdn/.
- Audit leftovers fixed: the first 5 cards load their pictures right away (eager, high priority); card
  gallery links are out of the Tab order (the detail panel lists them), so a page of cards is ~160 Tab
  stops instead of ~350; reduced motion now turns slides, zooms and spins into fades (the detail
  panel fades in) instead of stopping all motion. 4 Everything sites now on suspended or parked
  domains (N.E.R.D, Think Blink, Create Pilates, I AM SACHA) moved to the Archive.
- Cookie banners: `scripts/consent.ts` blocks the common consent platforms (OneTrust, Cookiebot,
  Usercentrics, Didomi, CookieYes, WordPress plugins…) and removes leftover fixed boxes that ask
  about cookies, with their backdrop and scroll lock; nothing is clicked or accepted. Both capture
  scripts use it. `capture-showcase.ts --banners <ids>` retakes only sites showing a banner now
  (img/c2/, after a 6 s wait); a 60-site sample found 8 (~13%). A retake that shows much less
  than the old screenshot outside the banner's area (an intro or loader) is set aside under
  <batch>/rejected/ and the old one kept. Full clean-up of all 10,849 live sites running.
- Cookie-banner clean-up done: all 10,845 live sites scanned; 1,450 screenshots retaken without the
  banner (img/c2/), 38 kept their old one (retake showed less; set aside in tmp/banners-run2/*/rejected),
  204 couldn't load and keep theirs. 259 Top picks' detail pages retaken banner-free (img/details/v3/),
  and 39 of the 86 old 1x detail captures now sharp (46 remain). Random checks all load from Pages and
  show no banner. Later: newsletter and promo pop-ups (not cookie ones) still appear on a few sites.
- Speed pass: directory data, /showcase.json and site details sit in Next's data cache for 10 min
  (tag `showcase`, cleared by editors' actions), so most visits skip Supabase (local TTFB ~400 ms → ~25 ms).
  border-beam, liquid-gooey, thinking-orbs, the editor tools, toaster and account menu load after the
  page; signed-out visitors skip the editor check. Home JS 250 → 168 KB gz. Cards are memoized; the
  panel prefetches on hover/touch and slides up with a skeleton (layout + loading.tsx).
  Live Lighthouse before → after (score, TBT): mobile / 73→91 (607→119 ms), all 77→86, portfolio
  78→86, site 89→96; desktop / 92→100, all 86→100, portfolio 95→100, site 85→98 (TBT now 0). Mobile LCP
  still 2.7-4.0 s (simulated; scripts before first paint). Live TTFB 0.4-1.8 s → 0.25-0.57 s.
- Card thumbnails at 720px: copies of all 11,760 thumbnails (~16 KB vs ~38 KB) on a third Pages project,
  openrefs-thumbs-sm; cards pick them with srcset/sizes, 2x+ screens still get 1280px. small-thumbs.json
  lists which paths have a copy, so newer captures fall back to the full picture. Live images per page:
  mobile 199 → 78-98 KB, desktop 1.3 MB → 0.5-0.57 MB; mobile scores / 93, all 88, portfolio 88.
- cdn-sync.ts now makes the 720px copy of every card screenshot (from the mirror, cdn/openrefs-thumbs-sm)
  and uploads openrefs-thumbs-sm before a batch is recorded, so every recorded screenshot has one;
  small-thumbs.json is gone and the site always offers the small copy. Tested with a dummy --add batch
  (no upload). The next daily run also drops 187 detail captures no row uses from openrefs-details.

### Daily captures scheduled (2026-11-01)
- "Openrefs daily captures" is now registered in Windows Task Scheduler (daily 11:30, catches up if the PC was off).
- First run failed: Playwright needed a new Chromium build (installed), and the expired `wrangler login`
  can't renew unattended. `cdn-sync.ts` now passes CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID from
  .env.local to wrangler; the owner adds a token with "Cloudflare Pages: Edit".
- The 03:00 UTC refresh cron was on, but every save since 2026-10-30 hit the 8 s statement timeout:
  `add_showcase_entries` matched on lower(url)/lower(name) with no index (2 full scans of ~21k rows per
  entry). Added both expression indexes; a manual run then saved 38 new items and 45 credits.

### Nine more galleries in the daily refresh (2026-11-02)
- Added The FWA, Lapa Ninja, CSS Winner, Best Website Gallery, Dark Mode Design, Siiimple, Webdesign
  Inspiration, SaaS Landing Page and Ecomm.design (29 checked; these are free, active, no paywall on entries
  or live links). New entries only, no backfill.
- Galleries that show the live link only on the entry page get `entryLive`; the refresh reads at most 30
  new entry pages per gallery per run (known `source_url`s are skipped first). `?ref=` tags are stripped.
- Dry run: 8 of 9 read, live links found on every sampled entry. Lapa Ninja answers 403 to scripts (curl
  passes); kept in the list, not worked around. Later: CSS Nectar, Design Nominees, Framer Gallery, Admire
  The Web, Curated.design, A1 Gallery (sitemap diffs); Webflow, Landingfolio, CSS Light (HTML scraping).

### Resume here (paused 2026-11-02, 00:35 UTC)
- Today's 03:00 UTC refresh will be skipped (12 h limit after the 2026-11-01 19:22 manual run), so the
  nine new galleries first run 2026-11-03 03:00 UTC. Owner was asked whether to backdate the manual run's
  `ran_at` instead; not done. Check: `select ran_at, report from showcase_refresh_runs order by ran_at desc limit 1`
  (look for the new galleries' "N read" and `added`), then `tmp/daily-captures.log` after 11:30 local.
- Daily chain on the PC: Task Scheduler "Openrefs daily captures" (11:30, Git Bash) installs the
  Playwright browser, captures, then `cdn-sync.ts` uploads with CLOUDFLARE_API_TOKEN from .env.local.
- Unconfirmed: the 187 unused detail images expected to be pruned; every sync so far printed "0 removed".
- Lapa Ninja 403s scripts; if the first real run also shows "skipped (HTTP 403)", drop it.
- Next candidates (owner's call): the six sitemap-diff galleries in the entry above.

### Paused 2026-11-02: Style UI source and hidden gallery credits (branch wip/style-ui-hide-credits)
- Not on main and not live. Two commits plus one work-in-progress commit on this branch:
  - Style UI (style.ai.id) as a `cards` gallery over its 3 pages, free tools only: 47 (38 UI libraries →
    category `ui-kit` "UI libraries & components", 9 background/design.md tools → `design-tools`). Tags
    "ui library"/"design tool" keep them through categorize-showcase.ts.
  - Migration 20261102000200 (add_showcase_entries stores tags/category) is NOT applied; the function with
    Style UI is NOT deployed; the 47 tools are NOT imported or screenshotted.
  - Owner chose to hide all gallery credits on the public site, keeping showcase_features internally
    (refresh dedupe, Top picks, curate page). Done in code, typecheck/lint pass, NOT checked in a browser.
- Checked in pnpm dev (2026-11-02): home, a site page and /showcase.json show no "Featured on", gallery
  filter, "The galleries" footer or gallery names. /showcase.json still sent every item's gallery page
  (`sourceUrl`, mostly awwwards.com); it is now sent only for sites with no live link, as its comment said.
  lint, typecheck, build pass.
- Shipped 2026-11-02: merged to main and pushed (71cb9ae); migration 20261102000200 applied;
  showcase-refresh redeployed with Style UI; Style UI imported on its own (47: 38 ui-kit, 9 design-tools);
  capture-showcase.sh batch 55 took 43 of 46. Still without a picture: Uiverse, MOTION.ED, Rare UI (one 429,
  two 403s), and Design MD (marked as tried before this run). The live site wasn't checked after the deploy.
- Also still open from the "Resume here" entry above (first run of the nine new galleries on 2026-11-03).

### Five more galleries, and where the missing pictures are (2026-11-02)
- Added CSS Nectar (feed `?post_type=site`), Design Nominees (feedburner), Framer Gallery (listing page),
  Admire The Web and Curated (new `sitemap` kind: newest <lastmod> first, 30 per run, names from the entry
  page via `entryName`). A1 Gallery left out: it lists Framer templates. Dry run: all five read, live links
  on 29 of 30 sampled entries. Deployed and pushed 2026-11-02.
- Backlog: 9,038 of 19,934 listed sites have no picture (hidden). 3,726 have no live link (3,474 from One
  Page Love's backfill); 5,290 failed capture: dead DNS 1,564, 403 626, 404 488, blank 675, parked 438.
- Clean-up: One Page Love's entry pages gave a live site for only 34 of 3,474 (the rest link to archive.org);
  28 captured. Retry of 2,360 (403/blank/timeouts/5xx, 8 s wait, 45 s shot; tmp/run-retry2.sh) took 636.
  Unlisted (status hidden, not deleted): 2,952 dead (no DNS on recheck, parked, 404/410, bad certificate),
  3,692 with no live link, 1,730 still failing after two tries. Undo lists: tmp/hide-dead.sql,
  tmp/unlisted-no-url.txt, tmp/unlisted-no-picture.txt. Now 11,560 listed, every one with a picture.
- Speed: live Lighthouse with the PC idle: desktop 99/99 (/ and ?view=all), mobile 89/87, LCP 3.3-3.5 s
  (the first card, 67% load delay). Only the first card's picture is high priority now (was the first 5,
  competing on slow 4G). Runs taken while captures use the CPU read 55-76: measure with the PC idle.
- Later: daily captures still need this PC (no browser in Edge Functions; cdn-sync deploys the whole local
  cdn/ mirror), so moving them to CI means moving images to R2 first.

### Screenshots retaken: intros, loaders, video heroes and pop-ups (2026-11-03)
- Many "empty middle" cards were the capture, not the site: a fixed 2.5 s wait caught intros and
  "Loading 100%" counters, reduced motion kept video heroes paused on black, and WebGL ran on the software
  renderer. Captures now use the GPU and normal motion and wait (scripts/screen.ts) until nothing reads
  "loading", the middle isn't empty and the screen holds still (up to 12 s more). Error pages ("Unexpected
  Server Error", "Bad Gateway", host 404s) now fail; newsletter and offer pop-ups are removed with banners.
  Both capture-showcase.ts and capture-details.ts.
- Recheck of all 11,560 listed (`--recheck`, img/v3/, old kept when the new one shows less; tmp/run-recheck.sh),
  then every Top pick's details (tmp/run-details-recheck.sh, img/details/v3/). Batch 1: 379 of 400
  replaced, 20 kept, 1 parked. Open: confirm and unlist the dead sites the recheck finds.
- Resume here (2026-11-03 06:25): batches 1-7 done (2,653 of 2,800 replaced). The rest runs detached from
  any Claude session: tmp/run-all-rechecks.sh (thumbs recheck, then detail retakes; log tmp/recheck.log,
  ends with "== done"). Both runners resume after a stop and pause 11:00-11:45 for the daily job. Rerun
  with: Start-Process "C:\Program Files\Git\bin\bash.exe" /c/Projects/ref-index/tmp/run-all-rechecks.sh
  When done: collect failures in tmp/showcase-recheck/*/results.ndjson (no DNS, 404/410, error page,
  parked, bad certificate; not 403 or bot checks), retry them once, unlist what fails again (keep an undo
  list), then write the final numbers here.
- Recheck finished (2026-11-03, `== done` 15:50). Thumbnails: 10,905 of 11,560 replaced, 655 kept as they were
  (492 "looks emptier", 51 blank, 51 status 403/402/429/5xx, rest timeouts, bot checks, network blocks). Top pick
  details (img/details/v3/): 1,703 of 1,866 retaken, 163 failed.
- Dead sites: 160 candidates (no DNS, 404/410, error page, parked, bad certificate; 137 of them were detail
  "no DNS" failures from a network blip). Retried once (tmp/dead-retry/): 135 loaded, 5 failed for other
  reasons (blank, 503) and stay listed, 20 failed again. Those 20 are now status 'hidden' (none was a staff pick);
  listed 11,540, hidden 9,478. Undo: tmp/unlisted-2026-11-03-undo.sql (ids in .txt, previous state in .json).
  Not touched: 403, bot check, timeouts, "looks emptier", odd SSL errors (unrecognized name, cipher mismatch).
- Still open: the older "Later" items and the pictures still missing for sites that fail with 403 or 429.
- Resume here (2026-11-03, after the recheck and dead-site cleanup): nothing is running in the background.
  Next, in order: (1) check the live site https://ref-index.vercel.app in a browser (home, a /site/[id] page,
  /showcase.json; no "Featured on" or gallery names; the 20 unlisted sites are gone from search); not yet done
  since the 2026-11-02 Style UI deploy. (2) Fix the "about 350 Tab stops on a page of cards" accessibility issue
  (see the 2026-11-02 "Still open" note): each card should be one tab stop or a short roving set, with
  visible focus; the top row of pictures loads lazily (check LCP priority too). lint, typecheck, build must
  pass; check in pnpm dev with keyboard only. Not in scope: pictures for 403/429 sites, the "Later" list.

### Live check and one tab stop per card (2026-11-03)
- Live site checked: home, a /site/[id] page and /showcase.json show no "Featured on" or gallery names; all 20 unlisted
  ids return 404 and the counts read 11,540. One cached search page still said 11,560 (cache from before the unlist,
  10 min); fresh queries give 11,540. Unlisting by SQL doesn't clear the "showcase" cache by itself.
- Cards: the name link has tabIndex -1, so each card is one tab stop (the picture link, now with a focus ring); its panel
  has "Visit site". 60 cards = 60 stops (was 120). LCP: first 5 pictures are eager, the first high priority; no change.
- Focus returns to the card after a panel closes (detail-sheet.tsx).
- Roving grid (directory.tsx useRovingGrid): the cards are one tab stop in total; arrows, Home and End move between them.
- Cache: POST /api/revalidate clears the showcase cache; run `node --env-file=.env.local scripts/clear-cache.ts` after
  bulk unlists/imports. Needs REVALIDATE_SECRET in .env.local AND in Vercel (set 2026-11-03; live call returned 200).
- Resume here (2026-11-03, after the tab-stop work): nothing is running in the background; everything is pushed.
  The 2026-11-03 "Resume here" items (live check, tab stops) are done. Left, none started: the "Later" list (line ~178)
  and pictures for sites that fail with 403/429. Not checked: closing a panel with the x button or backdrop still
  returns focus to the card (only Escape was tried). After any bulk unlist/import, run scripts/clear-cache.ts.

### Plan: "Later" items and pictures for 403/429 sites (2026-11-04)
- Owner's choice: do everything that can be done, in this order. Nothing started yet.
- Policy kept: bot checks and 403s are not worked around (no disguised browser). Only use what the site
  publishes openly.
- Numbers (tmp/showcase-retry2/*/results.ndjson, hidden sites with no picture, list tmp/unlisted-no-picture.txt):
  595 status 403, 136 bot check page, 10 status 429. Also Uiverse, MOTION.ED, Rare UI (Style UI). The 51 listed
  sites that hit 403/402/429/5xx in the 2026-11-03 recheck kept their old picture: nothing missing there.
1. Quick checks (small): closing a panel with the x button and the backdrop returns focus to the card (only
   Escape tried); latest `showcase_refresh_runs` report shows the nine 2026-11-02 galleries read; drop Lapa Ninja
   if it reads "skipped (HTTP 403)"; confirm the 187 unused detail images were pruned (sync said "0 removed").
2. og:image pictures (high value, medium): for the 403/bot-check/429 hidden sites, fetch the home page once with
   a plain request (generic client name, no contact details), read og:image / twitter:image; skip if that is 403
   too or the image is a logo/tiny (< 600 px wide). Resize to 640x400 WebP cover, save as thumb with a flag that it
   is the site's share image, not a screenshot (new column via a new migration). List again only sites that get
   one; keep an undo list. Then `node --env-file=.env.local scripts/clear-cache.ts` and cdn-sync.
3. Slow 429 retry (small): one capture per site, honour Retry-After, one try. About 13 sites.
4. Captures straight to cdn/, empty the Supabase `showcase` bucket (684 MB of 1 GB; medium-large). Unblocks 2x
   detail images (~250 MB) and details for every site.
5. Real award dates per gallery (`first_seen` is the import day; medium).
6. More galleries by HTML scraping: Webflow, Landingfolio, CSS Light (medium).
7. Captures in CI instead of this PC (large; needs 4 and images on R2).
8. Small gaps: non-English category matching; `add_showcase_entries` name-only match; recapture the 5
   "blocked on this network" sites from another network (needs the owner's network).
9. Upload (private library): bulk tagging, HEIC, paste from clipboard, remove failed originals.
- Resume here (2026-11-04): nothing running in the background. Start at step 1, then 2. Each step: lint,
  typecheck, build pass; commit with the GitHub-linked email; short entry here. Steps 4 and 7 need design
  choices: stop and ask the owner before starting them.

### Quick checks, share pictures for 403/bot-check sites, 429 retry (2026-11-04)
- Step 1: panel focus returns to the card with the x button and with a backdrop click (live site, real clicks).
  Detail images: cdn-sync now prunes 150 unused files from the mirror (earlier runs said 0; uploaded to Pages).
  BLOCKER: the daily `showcase-refresh` function dies with WORKER_RESOURCE_LIMIT now that it reads 22+ galleries
  (run 6 on 2026-11-03 and a manual run 2026-11-04 left an empty report, run 7). The nine 2026-11-02 galleries
  have never been read; Lapa Ninja's feed answers 200 to curl, its status from the function is unknown. Fix
  (not done): read galleries in slices per call (several cron jobs or a `?from=` parameter). Daily run is
  skipped until 12 h after run 7.
- Step 2: scripts/og-images.ts read the home page once per site (741 sites: 403 / bot check / 429 / Style UI):
  448 home pages answered 403 and 5 answered 429 (skipped), 184 had no og:image, 22 were too small or not landscape,
  the rest failed. 47 pictures, 10 dropped because several sites shared one picture, so 37 sites are listed again
  (listed now 11,577) with `thumb_is_share_image = true` (migration 20261104000100). Undo: tmp/og/batch-1-undo.sql.
  Images uploaded with cdn-sync, cache cleared. Not done: showing "share image" on the card.
- Step 3: 11 sites with 429 retried once (no 429 header read; the script reports only the status): all 11 still
  blocked (10 x 429, 1 x 403). Nothing changed.
- Resume here (2026-11-04): nothing running; everything pushed. Next is step 4 or 7 (need the owner's
  choice), or first fix the refresh function (slices) since it blocks new galleries.

### Refresh in slices, GradientDeck UI imported (2026-11-04)
- Refresh fix deployed: `showcase-refresh?slice=0..5` reads about 5 galleries per call; cron jobs
  showcase-refresh-slice-0..5 at 03:00-03:25 UTC replace showcase-refresh-daily (supabase/schedule_showcase_refresh.sql).
  Manual test of slice 0: 132 read, 71 items added, no error. Slices 1-5 first run 2026-11-05 03:05-03:25 UTC:
  NOT yet checked (look at showcase_refresh_runs; an empty report means the slice died). Land-book still 403.
- GradientDeck UI (ui.gradientdeck.com, DESIGN.md files made from real sites; robots allows /styles/) added as a
  `sitemap` gallery (30 newest per refresh) and imported in full with scripts/import-sitemap-gallery.ts: 1,275
  entries read, 1,272 with name and live link, 752 new items and 1,249 gallery credits. Listed now 12,400.
  Two crawlers ran at once by mistake (restart); results deduped. New items have no picture until the daily captures.
- Idea (not started): our own DESIGN.md per site (measured styles + written summary), prototype on ~20 sites first.

### Step 4 done: Supabase `showcase` bucket emptied; refresh slices checked (2026-11-05)
- Refresh slices: all six ran 2026-11-05 03:00-03:25 UTC with no error (read 182/123/81/154/247/175, items added
  18/38/33/88/43/75). The slice fix works.
- Before deleting, checked every image the DB points to on Pages: 13,263 thumbnails (full and 720px copies) and
  5,983 detail images, 32,509 requests, all 200 (one network error that was 200 on retry). Captures already went
  straight into cdn/ and Pages (`cdn-sync --add`), so only the old copies were left. Ran tmp/empty-showcase-bucket.sh:
  `storage.objects` for bucket showcase is now 0 objects, 0 MB (was 21,761 files, ~696 MB); the live site loads.
  cdn/ (682 MB details, 556 MB thumbs) plus Pages are now the only copies: back up cdn/. cdn-sync's old-bucket
  fallback no longer finds anything (harmless).
- Step 7 (captures in CI) NOT started: needs the owner's choices (CI service, where the images live: R2 or keep
  Pages and download the mirror each run, where the Cloudflare and Supabase tokens go).

### Resume here: step 7, captures in CI (2026-11-05)
- State: everything pushed; nothing running in the background. Steps 1-4 of the plan are done (see the entries above).
  The refresh runs as six slices; Supabase `showcase` bucket is empty; images live only in cdn/ and on Cloudflare Pages.
- Backup made 2026-11-05: C:\Projects\ref-index-backup-2026-11-05 (cdn/ 33,687 files, .env.local, .env.production,
  tmp undo/import lists). Same disk as the project: the owner should copy it to an external drive or cloud.
- Facts: repo hystericmoon/ref-index is PRIVATE (GitHub Actions: 2,000 free min/month; estimate 20-40 min/day, not
  measured). gh is installed (C:\Program Files\GitHub CLI\gh.exe, not on the Git Bash PATH) and logged in.
  The owner has NO domain on Cloudflare. Daily job today: scripts/daily-captures.sh on the PC (Task Scheduler,
  11:30 local): capture-showcase.sh, capture-details.sh, cdn-sync.ts (which deploys the whole cdn/ mirror to the three
  Pages projects openrefs-thumbs, openrefs-thumbs-sm, openrefs-details; wrangler needs CLOUDFLARE_API_TOKEN).
  DB writes use `supabase db query --linked` (needs an access token in CI).
- Agreed plan (owner's go-ahead pending their R2 setup): keep Pages serving (site code and .env.production unchanged);
  use a Cloudflare R2 bucket `openrefs-images` (free: 10 GB, free downloads; the mirror is ~1.2 GB) as the MASTER copy.
  CI job: download the mirror from R2, capture new items (capture-showcase, capture-details, og images if wanted),
  upload new files to R2, run cdn-sync (deploy to Pages). Rejected: Worker on workers.dev (100k requests/day),
  Actions cache as master (evicts after 7 days), r2.dev address (testing only, rate-limited).
- Owner must first: create the R2 bucket and an Object Read & Write token (bucket-scoped) and put R2_ACCESS_KEY_ID and
  R2_SECRET_ACCESS_KEY in .env.local (do not read or print the values). Later `gh secret set` for CLOUDFLARE_API_TOKEN,
  CLOUDFLARE_ACCOUNT_ID, R2 keys, SUPABASE_ACCESS_TOKEN, and the Supabase project ref/DB password as needed (ask first).
- To build: (1) one-off upload of cdn/ to R2 (S3 API via @aws-sdk/client-s3 or rclone; verify counts match 33,687 files);
  (2) cdn-sync: option to pull the mirror from R2 and push new files; (3) .github/workflows/daily-captures.yml (cron
  after the 03:00-03:25 UTC refresh, e.g. 05:00 UTC; install Chromium with Playwright; GPU/WebGL differs from the PC:
  compare a few captures); (4) keep the PC job as fallback until three CI runs are checked, then disable it;
  (5) measure minutes used in the first week. Stop and ask before storing secrets in GitHub or disabling the PC job.
- Other open items: Land-book 403 in the refresh (skipped); "DESIGN.md per site" idea is ON HOLD (owner said wait).

### Step 7, captures in CI: R2 in place, CI blocked by GitHub billing (2026-11-05)
- R2 bucket openrefs-images is the master copy: one-off upload of cdn/ matched exactly (33,687 files: thumbs
  13,264, thumbs-sm 13,264, details 7,159, incl. one _headers each; 1.62 GB). cdn-sync.ts now fills the mirror
  from R2, uploads new files to R2 and drops unused ones (skips removal if over 10% / 200 files) before each Pages
  deploy; the empty Supabase bucket fallback is gone. The PC job runs the same script, so it keeps R2 current too.
- .github/workflows/daily-captures.yml: 07:00 UTC (after the PC job at 04:30 UTC) and on demand (inputs
  max_batches, limit); cdn/ cached between runs. Capture scripts take CAPTURE_LIMIT, CAPTURE_WORKERS, MAX_BATCHES.
  Seven repo secrets set (Supabase URL/publishable key, Cloudflare token/account, R2 keys, SUPABASE_ACCESS_TOKEN =
  scoped token "openrefs-ci": ref-index project, Database read-write, Project Settings read, never expires).
- Blocked: the first manual run (42035641935) didn't start: "recent account payments have failed or your spending
  limit needs to be increased" (GitHub Billing & plans). Owner to fix, then rerun: gh workflow run
  daily-captures.yml -f max_batches=1 -f limit=8. Not yet checked: CI captures vs PC (no GPU), minutes used,
  `supabase db query --linked` with the scoped token. PC job unchanged and still the daily job.
- Open: 269 items with no thumb_checked_at (today's PC batch 58 "recording failed"); the next run retries them.

### Step 7 done: captures run in GitHub Actions (2026-11-05)
- Repo made PUBLIC by the owner (no Actions budget; public repos run free). History checked first: no secrets
  ever committed (only empty placeholders in .env.example). The "Blocked" note above is resolved.
- Manual run 42040354919 (max_batches=1, limit=8): mirror restored from cache + R2 (33,684 images, 0 failed),
  6 of 8 sites captured, recorded, uploaded to R2 and deployed to all three Pages projects (all 6 return 200 on
  thumbs and thumbs-sm). 5 min 13 s wall time. Two fixes on the way: capture-showcase.sh now creates its batch
  folder (fresh runner had none), and CI writes supabase/.temp/pooler-url (direct DB host is IPv6-only, runners
  aren't). Recording errors are now printed instead of only "recording failed".
- Screenshot quality: wisprflow.ai looks like a PC capture; wovenwhisky.com shows a loader over its hero
  (likely a video Chromium can't play without the GPU/codecs). Compare a few more in the next runs.
- Next: the 07:00 UTC schedule runs from 2026-11-06. Keep the PC job (11:30 local) until three CI runs are
  checked; ask the owner before disabling it. 263 items still wait for screenshots (PC batch 58's SQL is valid;
  its failure looks transient). Later: bump actions to Node 24 versions (deprecation warning); measure minutes.

### Site audit, dead sites hidden, Archive removed (2026-11-05 night)
- Audit (scripts in tmp/site-audit/): live site crawl 213 pages all 200, 716 images OK; all 33,696 image paths
  load from Pages; liveness of all 12,695 listed sites (live-check.mjs, retry.mjs, browser-check.mjs).
- Hidden 66 (status 'hidden'): 21 confirmed dead in a real browser (no DNS, 404/site-not-found, persistent 5xx,
  dead campaign pages) + the 51 former Archive items (capture failed). List: tmp/site-audit/hidden-2026-11-05.json,
  undo: tmp/site-audit/hide-2026-11-05-undo.sql. Listed now 12,629. NOT hidden: 12 that only timed out from this
  PC (tmp/site-audit/unsure-timeouts.json; may be the ISP), and false alarms (ISP cert interception on
  vimeo/kraken/aave/questrade, header-size errors on webflow/maersk, uber's bot 404, 92 bot-blocked 403s).
- Archive view removed from the site (99137fc): views are top/all; ?view=archive falls back to top; footer says dead
  sites are removed. Owner's rule: dead sites are hidden, no archive. Cache cleared.
- REVALIDATE_SECRET had vanished from .env.local (lost when the R2 keys were added); restored that one line from
  the 2026-11-05 backup. Other names match the backup.
- Screenshot scores for all 12,314 listed (tmp/site-audit/shots.json, shot-scores.mjs). 829 suspects (empty middle
  flatMid>=0.95, entropy<0.5, plus 20 seen by eye: ferrari bot check, classroom.google sign-in, swimclub.co shows
  Google, loaders on valkai/thirdway/gang.tv/pixelismo/..., gates on daikifujita/lorenzolottici, age checks on
  drinkyodo/talkencore) in tmp/site-audit/retake-ids.txt.

### Resume here (2026-11-05 23:15 local): finish the screenshot retakes and flag what's left
- RUNNING detached: tmp/site-audit/run-retakes.sh (retakes the 829 with --recheck --prefix v4 --wait 8000
  --settle-max 20000, 10 workers, 300 per batch, folders tmp/showcase-retake-1105/batch-N; each batch is added to
  R2 + Pages, then recorded; old shot kept when the retake looks emptier, rejects in batch-N/rejected/).
  Log: tmp/site-audit/retakes.log, ends with "== done HH:MM" (expected ~00:30). Check it's alive:
  Get-CimInstance Win32_Process | ? CommandLine -like '*run-retakes*'. If it died, rerun (resumes, skips tried ids):
  Start-Process "C:\Program Files\Git\bin\bash.exe" -ArgumentList "-c","'bash /c/Projects/ref-index/tmp/site-audit/run-retakes.sh > /c/Projects/ref-index/tmp/site-audit/retakes.log 2>&1'" -WindowStyle Hidden
  (A first attempt was killed; its stray img/v4 files were removed from cdn/ and R2; DB had no v4 paths.)
- Then: (1) per batch, check "replaced of N" and that no "recording failed"; (2) re-score the 829 with their current
  thumb_path (adapt shot-scores.mjs to the id list), make numbered sheets (node tmp/site-audit/sheets.mjs <list.json>
  tmp/site-audit/after) and look at every still-suspect one; (3) flag the ones a retake can't fix in the /curate
  Flagged queue: update showcase_items set ai_flag='broken' (bot check, sign-in, error, blank, loader/intro still on,
  enter/age/sound gates) or 'low_quality' (cropped, banner-covered, mostly empty), reviewed_at stays null; the owner
  decides Keep/Hide there. Save the flagged ids + reasons to tmp/site-audit/flagged-2026-11-06.json; (4) clear the
  cache (node --env-file=.env.local scripts/clear-cache.ts) and spot-check a few retaken cards on the live site;
  (5) short progress entry, commit, push.
- Owner decides in the morning: the Flagged queue in /curate; the 12 unsure timeouts (hide or keep).
- Also running daily: PC job 11:30 local, CI 07:00 UTC (both run cdn-sync; the retake job should be done long before).

### Screenshot retakes finished, unfixable ones flagged (2026-11-06)
- Retake job done 23:49: batch 1 283/300, batch 2 273/300, batch 3 223/229 replaced, all recorded (779 of 829 now on
  img/v4; 50 kept their old shot, 18 rejects). Re-scored the 829 (tmp/site-audit/rescore.mjs → after.json): 693 still
  scored suspect, all looked at on 18 numbered sheets (tmp/site-audit/after/); most are just minimal designs.
- Flagged 419 in /curate (250 broken: loaders, enter/sound/age/password gates, bot check, sign-in, errors, private,
  coming soon; 169 low_quality: mostly empty, hero/video not loaded, popups). Nothing hidden, reviewed_at untouched.
  Ids + reasons: tmp/site-audit/flagged-2026-11-06.json; undo: flag-2026-11-06-undo.sql. Cache cleared; live cards
  checked (rickardsund, yinger.dev, eleven-eleven serve v4). No code changes.
- Owner decides: Flagged queue (420 incl. 1 older); the 12 unsure timeouts (tmp/site-audit/unsure-timeouts.json).

### Fix list: FWA and Lapa Ninja off, share-image label, Actions on Node 24 (2026-11-06)
- Refresh: The FWA's /rss is gone (404); its new feed links /w/<slug> pages whose live link only comes from /api, which
  robots.txt disallows, so it's `off` (the old code read /api too). Lapa Ninja `off` (still 403 from the function).
  New `off` field keeps every other gallery in its slice. Land-book reads again (50 on 2026-11-05).
  NOT DEPLOYED: the PC's Supabase login is a limited token (no edge_functions permission); until the owner signs in
  with full access, runs keep reporting both as skipped (harmless).
- Share image: migration 20261106000100 (search_showcase returns thumb_is_share_image), applied. Cards show a
  "Share image" chip, the site page says so (checked live on Spicy NoSpicy). Cache cleared.
- Actions moved to the first Node 24 majors (checkout/setup-node/pnpm/cache v5, upload-artifact v6); manual run
  42139693939 (2 sites) passed in 4.5 min, no Node 20 notice. Repo-local git identity set (GitHub-linked email).
- The 3 sources without thumbnails no longer show anywhere (gallery-search tab is gone).

### Resume here (2026-11-10): deploy the refresh function with The FWA and Lapa Ninja off
- Everything else from the 2026-11-06 fix list is live (share-image label, Actions on Node 24). Only the
  `showcase-refresh` Edge Function is NOT redeployed: the 2026-11-10 run still says The FWA "skipped (HTTP 404)".
  The code on main already has `off:` for The FWA and Lapa Ninja (supabase/functions/showcase-refresh/galleries.ts).
- Blocker: the PC's Supabase CLI login is the scoped token `openrefs-ci` (no edge_functions permission).
  Likely cause: `supabase login` run inside C:\Projects\ref-index picks up SUPABASE_ACCESS_TOKEN from .env.local
  (the CI token) and stores it, so it "logs in" instantly with no browser. The account also has an older full
  token "cli_Hosni@HAHO-ROG" (LEGACY). Owner fix, from a folder WITHOUT .env.local:
    cd C:\Projects ; .\ref-index\node_modules\.bin\supabase logout --yes ; .\ref-index\node_modules\.bin\supabase login --agent no
  then approve in the browser; a new cli_ token should appear at supabase.com/dashboard/account/tokens.
  Check: `supabase functions list` lists showcase-refresh. Deploy (JWT check off, as cron calls it that way):
    .\node_modules\.bin\supabase functions deploy showcase-refresh --no-verify-jwt
  Verify with the next 03:00 UTC run: The FWA and Lapa Ninja report "off (...)". The daily PC job uses the same
  CLI login for DB writes, so a full token keeps it working.
- Owner decisions still open: Flagged queue in /curate (420), 12 unsure timeouts (tmp/site-audit/unsure-timeouts.json),
  disable the PC job after 3 good CI runs (ask first), copy C:\Projects\ref-index-backup-2026-11-05 off this disk.
- docs/oracle/ is untracked and not from this work; left alone.

### showcase-refresh redeployed, The FWA and Lapa Ninja now "off" (2026-11-10)
- Owner logged in again from C:\Projects (outside ref-index). Inside ref-index the CLI still uses the CI token from
  .env.local (functions list gave 403 there), so run CLI commands from C:\Projects with
  `--workdir C:/Projects/ref-index --project-ref kolzsxfgqodulzteocnd`.
- Deployed with `--no-verify-jwt` (version 7; cron sends no Authorization header, so JWT on would reject it).
  The older "JWT verification on" note near line 172 is outdated.
- Manual call of all 6 slices (16:25 UTC): The FWA "off (feed moved...)", Lapa Ninja "off (answers 403...)".
  Not caused by the deploy, but worth watching in the 2026-11-11 03:00 run:
  slice 3 returned WORKER_RESOURCE_LIMIT (see the older blocker note; it ran fine at 03:15 today);
  Land-book "skipped (HTTP 403)" (49 read at 03:00, Cloudflare flaps); Admire The Web "0 read" (30 at 03:00).
- Slice 3 now has a run row from 16:25, so it can't be re-called until 04:25 UTC (12 h limit).

### Job 2 step 1: Oracle A1 VM blocked, out of host capacity (2026-11-10)
- Signed in by the owner (Free Trial tenancy, Batam / ap-batam-1, one AD). Create-instance form filled and accepted:
  openrefs-capture, Ubuntu 24.04, VM.Standard.A1.Flex (shown "Always Free-eligible") 2 OCPU / 12 GB, 50 GB boot
  (10 VPU), public IPv4, own SSH key (C:\Users\Hosni\.ssh\id_ed25519_openrefs, no passphrase), cloud-init pasted.
  Create failed: "Out of capacity for shape VM.Standard.A1.Flex in availability domain AD-1". STOPPED as planned;
  no instance exists, nothing paid for or upgraded. Steps 2-4 not started.
- Created in the tenancy (no cost, no price shown): VCN openrefs-vcn (10.0.0.0/16), internet gateway openrefs-igw,
  default route 0.0.0.0/0 -> openrefs-igw, public subnet openrefs-public (10.0.0.0/24), default security list
  (still allows SSH 22 from anywhere: restrict to the owner's IP once a VM exists, then delete it after Tailscale).
  No NAT or service gateway on purpose (not marked Always Free). The console's "create new VCN" option would not
  enable a public IP, so the VCN was made by hand first.
- Retry later: Create instance, pick the existing openrefs-vcn / openrefs-public, same values.

### Job 2 step 1 retry: still out of host capacity (2026-11-10, evening)
- Console was still signed in. Pressed Create twice on the existing review page (openrefs-capture, A1.Flex 2 OCPU / 12 GB,
  50 GB boot, openrefs-vcn / openrefs-public, public IPv4, cloud-init, id_ed25519_openrefs key). Both gave the same
  "Out of capacity for shape VM.Standard.A1.Flex in availability domain AD-1". No instance created, nothing paid or upgraded.
- STOPPED per plan. Pilot gate, mirror/backup gate and systemd timer not started (they need the VM). PC job untouched.
- Next: retry Create later (the form is still open in the browser pane, tab on cloud.oracle.com/compute/instances/create).

### Job 2 step 1: smaller shape also out of capacity (2026-11-10, night)
- Owner ruled out pay-as-you-go. Changed the form shape to VM.Standard.A1.Flex 1 OCPU / 6 GB (review page confirmed; rest unchanged,
  still Always Free-eligible). Create gave the same "Out of capacity ... AD-1". No instance, nothing paid or upgraded.
- Hourly retry job (:17) keeps pressing Create on this 1 OCPU / 6 GB form. If it succeeds, resource-heavy gates (pilot) must
  size for 6 GB RAM. PC job untouched, docs/oracle/ untouched.

### Job 2 step 1: Oracle session expired, hourly retry stopped (2026-11-11)
- Earlier retries (2 on 2026-11-11) still "Out of capacity" for the 1 OCPU / 6 GB form. The latest retry found the console signed out
  (login.ap-batam-1.oraclecloud.com, HTTP 400 page). Needs the owner to sign in again; the hourly retry job was cancelled.
- No instance exists, nothing paid or upgraded. PC job and docs/oracle/ untouched.

### Job 2 step 1: re-signed in, form rebuilt, still out of capacity (2026-11-11)
- Owner signed in again. Rebuilt the Create form from scratch: openrefs-capture, Ubuntu 24.04, A1.Flex 1 OCPU / 6 GB (Always Free-eligible),
  openrefs-vcn / openrefs-public, public IPv4, own public key (pasted, public half only), 50 GB boot, cloud-init pasted (unchanged from docs/oracle).
- Create: same "Out of capacity ... AD-1". No instance, nothing paid or upgraded. Hourly retry (:17) re-enabled; stops if the session expires again.

### Job 2 (Oracle VM) dropped by owner (2026-11-11)
- Owner said to forget about it. Hourly retry cancelled. No VM was ever created; nothing paid or upgraded.
- Left in the Oracle tenancy (free, unused): VCN openrefs-vcn, internet gateway openrefs-igw, subnet openrefs-public, default security list (SSH 22 open to anywhere, but no VM to reach).
- Pilot gate, mirror/backup gate and systemd timer not done. PC job untouched, docs/oracle/ untouched.

### 12 unsure timeouts re-checked, 1 hidden (2026-11-10)
- Plain request from the PC: 200 tvaq.ru, massimobonini.com; 403 nationaltraveller.com, dailyfx.com (block bots; kept);
  404 maxkorzh.live/en/ -> hidden (undo: tmp/hide-maxkorzh-undo.sql); still timing out/failing: gate108.cc, ny.paraweb.me,
  aaugh.it, cv.okfoc.us, brainstormgame.ru, a-way-to-go.com, zzdo.ru (left listed; may be this PC's ISP).
- Cache not cleared (public JSON can show the hidden site up to 10 min).
- Next for those 7: re-check from GitHub Actions (different network). Owner decides.
- DNS check of the 7 still-failing sites via dns.google: all resolve (gate108.cc, ny.paraweb.me, aaugh.it, cv.okfoc.us, brainstormgame.ru,
  a-way-to-go.com, zzdo.ru), so none is provably dead; left listed. A real check needs a non-PC network (GitHub Actions) and a pushed workflow: not done, owner's call.

### Flagged queue reviewed by Claude at the owner's request; 7 unreachable sites hidden (2026-11-10)
- One-off CI workflow (run 42908090270, GitHub network) got the same timeouts/failure for the 7 sites (gate108.cc, ny.paraweb.me,
  aaugh.it, cv.okfoc.us, brainstormgame.ru, a-way-to-go.com, zzdo.ru): unreachable from two networks, so hidden. Workflow file removed again.
- Flagged queue (251 broken: loaders/gates/errors/private/coming soon; 169 low_quality: mostly empty) hidden, same rule as the 364 weak sites
  hidden on 2026-11-05 (a card whose picture is a loader, gate or empty page is not a useful reference). No staff picks were affected.
  425 sites hidden in total (queue + the 7), reviewed_at set. Undo: tmp/site-audit/hide-2026-11-10-undo.sql (ids in hide-2026-11-10-ids.txt).
  Caveat: some are fine sites whose screenshot just failed (loaders/gates); relist by id if the owner wants them back.
- Cache cleared. No code changes.

### Resume here (2026-11-10, end of session)
- Oracle A1 VM job (job 2) is dropped by the owner; no VM exists, nothing paid. Pilot/mirror/timer not done. Unused Oracle network
  pieces remain (openrefs-vcn, openrefs-igw, openrefs-public, default security list); delete only if the owner asks. PC job still the daily job.
- Next, after 03:00 UTC on 2026-11-11 (10:00 Batam): read the latest `showcase_refresh_runs` report (run CLI from C:\Projects with
  `--workdir C:/Projects/ref-index`, see the redeploy entry). Expect The FWA and Lapa Ninja "off". Look at: slice 3 WORKER_RESOURCE_LIMIT,
  Land-book 403, Admire The Web 0 read. Report only; change nothing unless asked.
- Owner decisions still open: copy C:\Projects\ref-index-backup-2026-11-05 off this disk; disable the PC job after 3 good CI runs (ask first).
  Flagged queue and 12 timeouts are done (425 hidden; undo tmp/site-audit/hide-2026-11-10-undo.sql).
- No background jobs or scheduled retries are running.

### Checked for the 2026-11-11 03:00 UTC showcase-refresh run: not run yet (2026-11-10, 23:12 UTC)
- Too early: the PC clock reads 2026-11-10 23:12 UTC, and the latest `showcase_refresh_runs` rows (ids 45-50) are still the manual call of 2026-11-10 16:24-16:27 UTC. No 03:00 run exists. Report only, nothing changed.
- What those 16:2x rows show (not the 03:00 run): The FWA "off", Lapa Ninja "off"; slice 3 (id 48) has a bare `{"slice": 3}` report, so it hit WORKER_RESOURCE_LIMIT; Land-book "skipped (HTTP 403)"; Admire The Web "0 read".
- Next: re-read after 03:00 UTC (10:00 Batam), same query: `select id, ran_at, report from showcase_refresh_runs order by ran_at desc limit 8`.

### Re-check 2026-11-11 14:14 UTC: no 03:00 UTC showcase-refresh run was recorded
- `showcase_refresh_runs` still ends at id 50 (2026-11-10 16:27 UTC, the manual call). Nothing from 2026-11-11 03:00 UTC, so the cron did not fire or did not log a row. Report only, nothing changed.
- Open: check the cron job (pg_cron / cron.job_run_details) and the Edge Function logs for 03:00 UTC. The FWA / Lapa Ninja "off" and the other three items cannot be confirmed from a scheduled run yet.

### Why no 03:00 UTC run was logged on 2026-11-11 (found 14:30 UTC, read-only)
- Cron fired on time: jobs 2-7 (`showcase-refresh-slice-0..5`) all "succeeded" at 03:00-03:25 UTC. But every call got HTTP 429 `{"skipped":"last run ..."}` (net._http_response ids 46-51): the function's 12 h limit, because the manual 6-slice call ran at 16:24-16:27 UTC on 2026-11-10 (only ~10.6 h before). Nothing was refreshed and no report row was written.
- So the four checks (The FWA/Lapa Ninja off, slice 3 WORKER_RESOURCE_LIMIT, Land-book 403, Admire The Web 0) still can't be confirmed from a scheduled run. Next chance: 2026-11-12 03:00 UTC (the 12 h window is long past). Avoid manual slice calls before then.
- No changes made (read-only queries on cron.job, cron.job_run_details, net._http_response).

### Plan: curate to the best, expand search and tags (2026-11-11, plan only, nothing changed)
- Facts: 12,308 shown on the homepage (listed, not dead; hidden are never counted). 12,319 listed, 0 staff picks, 2,473 in 2+ galleries ("top" view).
  9,933 hidden: 8,389 never reviewed with no picture (backlog), ~1,500 hidden by review (low_quality 533, broken 355, other 622). Do NOT delete hidden rows:
  the refresh does `insert ... on conflict (name, url) do nothing` (migration 20261029000100), so a deleted row comes back as a new listed site.
- Search today (search_showcase, migration 20261106000100): substring `like` on name, url, tags and gallery name; no typo tolerance, no synonyms, no relevance rank.
  Order is staff_pick, has picture, gallery_count, first_seen. Categories: 20 topic-only ids (agency 2,431 ... design-tools 8, ui-kit 36, web3 100); `tags` text[] is free text.
  Facet/tag tables (5 facets, 49 tags) belong to the private screens library (1 screen), not to the directory.
- Steps (each ships alone, in this order):
  1. Best-of tier: score listed sites (staff pick, gallery_count, award galleries, ai_flag clean, has screenshot), write a ranked shortlist to tmp/, owner approves in /curate,
     then set staff_pick on the approved set (reversible, nothing hidden or deleted). Open: target size (500 / 1,500 / 3,000) and criteria.
  2. Search: pg_trgm similarity + synonyms, rank by relevance first, then the current order; keep the URL-state rule (searchParams).
  3. Tags: add style, layout, colour, tech and mood dimensions beside the 20 categories (new migration, then ai-categorize.ts backfill; hand edits in categories_set_at stay).
  4. Refresh fixes: blocklist table checked by the refresh (lets hidden rows be deleted safely), cron overrides the 12 h limit, split slice 3 (WORKER_RESOURCE_LIMIT),
     drop or replace Land-book (403) and Admire The Web (0 read).
- Owner decisions open: target size, how "best" is judged, whether the 8,389 backlog gets a capture retry.

### Step 1 shortlist built, NOT applied (2026-11-11)
- Owner chose ~1,500. Pool: 12,193 listed sites with a picture, a link and no AI flag. Score = sum of gallery weights (Awwwards, CSS Design Awards, Apple Design Awards 3;
  Godly, Httpster, Minimal Gallery, One Page Love, Land-book, SiteInspire, Curated, CSS Winner 2; Brutalist 1.5; others 1) + 2 if in 3+ galleries + 1 if reviewed.
  Taken best first, max 375 per first category. Script: scratchpad rank.mjs; output in tmp/best-of/ (shortlist.json, shortlist-ids.txt, apply-staff-pick.sql, undo-staff-pick.sql).
- Result: 1,500 picked, cutoff score 5, where 435 sites tie (cut by newest first_seen, so the last ~300 are arbitrary). agency hits the 375 cap; dev (6), education (14), web3 (12) are thin because the pool is thin.
- Nothing written to the database. Next: owner reviews the shortlist, then run apply-staff-pick.sql (undo file ready), clear cache.

### Step 1 applied: 1,500 staff picks set (2026-11-11)
- Ran tmp/best-of/apply-staff-pick.sql: staff_pick = true on 1,500 listed sites (verified: 1,500 picks, 0 not listed, 12,319 still listed, nothing hidden or deleted). Undo: tmp/best-of/undo-staff-pick.sql.
- Homepage "top" view is still 2,473 (it is staff_pick OR 2+ galleries, and all 1,500 picks are already in 2+ galleries). Picks now sort first in search. To make "top" show only the 1,500, change the view rule in search_showcase / showcase_view_counts (new migration): not done.
- Public JSON is edge-cached up to 10 min, so the order may take that long to change.

### Step 1 finished: 6 un-picked, "top" view = staff picks only (2026-11-11)
- Un-picked 6 dated/one-off pages (Atlassian infographic, Clique: Defiantones, Veley / Ross Wedding, Design Week Portland, Not-Another-Bill, Temporary Measures): 1,494 picks.
  Kept the 5 Apple Design Award apps. Undo for all picks: tmp/best-of/undo-staff-pick.sql (the 6 were also in apply-staff-pick.sql; unpick-6.sql is the 6 alone).
- Migration 20261111000100_showcase_top_is_staff_picks.sql pushed (search_showcase, showcase_view_counts, showcase_category_counts: top = staff_pick). Live: top 1,494, all 12,308, archive 11.
  To revert the rule: re-create the three functions from 20261106000100 / 20261029000500 / 20261029000700. Public JSON edge-cached up to 10 min. Not code-built or linted (comment-only change in src/lib/db/showcase.ts).
- Next: step 2 (search), step 3 (tags), step 4 (refresh fixes). Optional: spot-check more of the score-5/6 picks in /curate.

### Step 2 shipped: search v2 (2026-11-11)
- Migration 20261111000200_showcase_search_relevance.sql pushed. search_showcase keeps its signature, so no app code changed. New: relevance ranking (exact name > prefix > word > substring > category > tag > gallery > url, +30 for staff picks);
  accent-insensitive (unaccent via new `name_norm`/`url_norm` columns kept by trigger showcase_items_set_norm, backfilled); category and synonym matching
  (table showcase_search_synonyms, ~150 terms, RLS public read: "restaurant"/"cafe" -> food, "store" -> shop, "crypto" -> web3 ...; edit rows to add more);
  typo tolerance ("resturant" -> Restaurant sites, "crypo" -> Cryptogram) that only runs when the normal match finds nothing. Every word must still match (AND).
- Tested in a rolled-back transaction, then live: restaurant 472, store 828, portfolio 1,774, minimal 2,146, resturant 5. Timing live (60 rows): 150-290 ms for searches, 99 ms for the empty query (was ~24 ms),
  vs ~90 ms before; public JSON is edge-cached 10 min. Possible later speed-up: skip the match step when the query is empty.
- Known gaps: transposition typos ("crpyto") miss (trigram only); tags are almost empty (201 of 12,308 sites), so tag search adds little until step 3. Not committed; lint/typecheck/build not run (no TS change). Rollback: re-create search_showcase from 20261111000100.

### Resume here (2026-11-11, end of session)
- Shipped and committed (14bc4c3 + this entry, pushed to main): 1,494 staff picks (the "top" view = staff picks only), search v2 (relevance, accents, synonyms, typo tolerance), both migrations live.
  Hidden rows stay hidden, not deleted: the refresh's `on conflict (name, url) do nothing` would re-add deleted ones (a blocklist table, step 4, is needed before any delete).
- Open, in order:
  1. 2026-11-12 03:00 UTC showcase-refresh check (read-only first). The 11-11 run was skipped (HTTP 429, 12 h limit after the manual call on 11-10). Query:
     `select id, ran_at, report from showcase_refresh_runs order by ran_at desc limit 8` via the CLI from C:\Projects with `--workdir C:/Projects/ref-index --project-ref kolzsxfgqodulzteocnd`.
     Answer: The FWA / Lapa Ninja "off"? slice 3 WORKER_RESOURCE_LIMIT (a bare `{"slice": 3}` report)? Land-book 403? Admire The Web 0 read? Do NOT call slices manually before then.
  2. Step 3 tags (Sonnet; same session as item 1). Plan: new `styles text[]` column (style, layout, colour) next to `categories`; extend scripts/ai-categorize.ts (Message Batches, ANTHROPIC_API_KEY in .env.local);
     run on the 1,494 picks first (a few dollars), review 50, then decide on the other ~10,800; add style words to showcase_search_synonyms; filter chips in the UI. Spend only after the owner says go.
  3. Step 4 refresh fixes: blocklist table, cron overrides the 12 h limit, split slice 3, replace Land-book / Admire The Web. Optional: speed up the empty query (99 ms, was 24 ms).
- Undo files (gitignored, on this disk): tmp/best-of/undo-staff-pick.sql, unpick-6.sql, shortlist.json. Rollback of the top rule / search: re-create the functions from migrations 20261106000100 / 20261029000500 / 20261029000700.
- Owner decisions still open: copy C:\Projects\ref-index-backup-2026-11-05 off this disk; disable the PC job after 3 good CI runs (ask first). docs/oracle/ and .claude/ are untracked and not from this work.
- No background jobs or scheduled retries are running. Not run this session: `pnpm build`, browser check of the live site.

### Step 3 tags: built, NOT applied, NO API money spent (2026-11-11, late)
- Part 1 (refresh check): the 2026-11-12 03:00 UTC run has not happened (PC clock 2026-11-11 15:55 UTC; latest `showcase_refresh_runs` id 50 is still the manual call of 2026-11-10 16:24-16:27). Nothing changed. The four answers must still be read after 03:00 UTC on 11-12.
  From the 11-10 manual rows (not the scheduled run): FWA "off", Lapa Ninja "off", slice 3 (id 48) bare `{"slice": 3}` = WORKER_RESOURCE_LIMIT, Land-book "skipped (HTTP 403)", Admire The Web "0 read".
- Code, committed: `src/lib/styles.ts` (34 tags: 12 style, 8 layout, 14 colour; ids unique across groups); migration `supabase/migrations/20261111000300_showcase_styles.sql`
  (`styles text[]` + `styles_checked_at` on showcase_items, GIN index, ~100 style synonyms, `showcase_style_counts()`, `search_showcase` gains `p_styles text[]` filter + style words in relevance; old 7-arg function dropped);
  `scripts/ai-categorize.ts` styles pass (`submit --task styles --picks`, then `collect` writes tmp/ai-categorize/styles.sql and styles-answers.tsv); filter chips (`StyleChips` in directory.tsx, URL `?style=minimal,dark`, AND match, hidden until tags exist).
  App code only sends `p_styles` when a chip is on and treats a missing counts RPC as "no chips", so the site works before AND after the migration. lint (0 errors), typecheck, build pass.
- NOT done: (1) the migration was NOT applied: `supabase db push` was denied by the auto-mode classifier. Apply it first: `node_modules/.bin/supabase db push --linked` (or `db query --linked -f` the file) from C:\Projects\ref-index. (2) The API run needs the owner's go (see cost below).
- Taxonomy: style = minimal, bold, brutalist, editorial, playful, retro, futuristic, luxury, corporate, organic, illustrated, immersive (max 2); layout = grid, bento, asymmetric, centered, split, full-bleed, sidebar, horizontal (max 2);
  colour = dark/light + monochrome, pastel, vibrant, neon, earthy, gradient + dominant hue red/orange/green/blue/purple/pink (max 3). Hints per tag are in styles.ts.
- Cost estimate (assumption, check current pricing before go): Haiku 5.5 via Batches (half price), 1,494 picks, one 1280x800 screenshot (~1.4k tokens) + ~250 text + ~1k cached system, ~60 output => ~3.7M input + ~0.1M output tokens, roughly $2-4 total. The other ~10,800 sites would be ~7x that.
- Next, in order: apply migration -> owner says go -> `node scripts/ai-categorize.ts submit --task styles --picks` -> wait -> `collect` -> `supabase db query --linked -f tmp/ai-categorize/styles.sql` -> delete tmp/ai-categorize/batch.json -> show 50 random rows from styles-answers.tsv joined to names for review -> clear cache -> check chips in browser.
- UPDATE (2026-11-11 late): migration 20261111000300 is now APPLIED live (owner ran `db push`; verified: 225 synonyms, search_showcase with `p_styles` works, "restaurant" still returns results). Still no tags filled and no API money spent: next is the owner's go, then `submit --task styles --picks`.

### Resume here (2026-11-22, styles pass by hand, IN PROGRESS)
- Part 1 DONE (read-only, 2026-11-22 runs ids 109-114, slices 0-5, all error null, 934 read, 22 added): The FWA "off" (feed moved, /api disallowed by robots.txt), Lapa Ninja "off" (403). Slice 3 did NOT hit WORKER_RESOURCE_LIMIT (full report, id 112). Land-book read 49 (no 403). Admire The Web "0 read" (slice 1, id 110). No HTTP 429 skips seen in the reports (net._http_response not queried). Only the newest 8 rows were read.
- Part 2 cost re-check: Haiku 5.5 = $0.10 in / $0.50 out per MTok, batch half price => ~$0.22 for the 1,494 picks (the "$2-4" line above used old pricing).
- BLOCKER: no ANTHROPIC_API_KEY in .env.local, no `ant` login, and the owner CANNOT use API billing. So `ai-categorize.ts submit/collect` is NOT used. Do not ask for a key again.
- Workaround (in progress): Claude tags the screenshots by eye. `tmp/ai-categorize/prep-sheets.mjs` (gitignored) pulled the 1,494 staff picks (status listed, styles_checked_at null, thumb_path set, staff_pick true, order by id) into tmp/ai-categorize/manual/: items.tsv (n, id, name, url) and 249 contact sheets sheets/sheet-NNN.jpg (6 per sheet, red number label = n; sheet S = items (S-1)*6+1..S*6).
- 10 Sonnet subagents were launched to write manual/answers-01..10.tsv (format `n<TAB>tag,tag`; ranges 1-150, 151-300, ... 1351-1494). Check which answers-NN.tsv files exist and have 150 lines (144 for #10); re-run only the missing/short ones.
- Next, in order: (1) verify all 10 answer files; (2) write a build script that joins answers to items.tsv, drops unknown ids, enforces the per-group max from src/lib/styles.ts (style 2, layout 2, colour 3), writes tmp/ai-categorize/styles.sql (same `update ... from (values ...)` shape as collectStyles) and styles-answers.tsv (id<TAB>tags); (3) `.\node_modules\.bin\supabase db query --linked -f tmp/ai-categorize/styles.sql`, verify counts in the DB; (4) show the owner 50 random sites (name, url, tags); (5) clear cache, check chips and "dark minimal" search in the browser; (6) commit, push, new Resume entry. No batch.json exists (nothing was submitted). Do NOT tag the other ~10,800 sites until the owner says so.
- Owner rule: save progress to this file after EVERY task; owner will clear the session and type "continue" => give a short briefing from the latest Resume entry, then carry on.

- UPDATE (2026-11-22, tagging done, SQL built, NOT yet applied): all 10 answer files are in (1,494 answers, 0 missing, 0 unknown tags, every item has dark or light). `node tmp/ai-categorize/manual/build-styles.mjs` (gitignored) wrote tmp/ai-categorize/styles.sql (500 rows per update) and styles-answers.tsv. Tag counts: light 872, dark 622, monochrome 593, minimal 574, bold 432, centered 409, full-bleed 343, editorial 323 ... bento 5, horizontal 9, neon 19. Token cost was ~0.9M (10 subagents, ~90k each), no API spend.
- Next: apply `.\node_modules\.bin\supabase db query --linked -f tmp/ai-categorize/styles.sql`, verify (count of staff picks with styles_checked_at set = 1,494), show 50-site sample, clear cache, browser check (chips, "dark minimal"), commit, push, new Resume entry.

- UPDATE (2026-11-22, styles APPLIED live): `supabase db query --linked -f tmp/ai-categorize/styles.sql` ran fine; verified 1,494 of 1,494 staff picks have styles_checked_at set, 0 with an empty tag list, and only those 1,494 of all listed sites are tagged. No batch.json exists (never submitted). 50-site sample (seed 1122) shown to the owner: colour and layout tags look solid; a few style tags are debatable (e.g. Squarespace Foundations "futuristic", Lazarev "corporate"). Left: clear cache, browser check (chips, "dark minimal"), commit/push, final Resume entry. The ~10,800 other sites stay untagged until the owner says so.

### Resume here (2026-11-22, styles pass for the 1,494 staff picks: DONE)
- Done: Part 1 answered (see the entry above: FWA and Lapa Ninja off; slice 3 fine; Land-book fine; Admire The Web 0 read). The 1,494 staff picks are tagged and live: tagged by hand from screenshots (no API key, owner cannot use API billing; ~0.9M plan tokens, no API spend) with 10 Sonnet subagents on 249 contact sheets, validated by tmp/ai-categorize/manual/build-styles.mjs (gitignored), applied with `supabase db query --linked -f tmp/ai-categorize/styles.sql`. DB check: 1,494/1,494 picks have styles_checked_at, none empty, nothing else tagged.
- Live check (cache cleared via scripts/clear-cache.ts, 200): chips show the right counts (Minimal 574, Dark 622, Light 872 ...); `?style=minimal,dark` = "174 of 1,494" (matches the DB); search "dark minimal" = "259 of 1,494", name matches first. No code changes were needed.
- Quality note: colour and layout tags look solid; some style tags are debatable (e.g. Squarespace Foundations "futuristic", Lazarev "corporate"). Rare tags are thin: bento 5, horizontal 9, neon 19.
- Open, none started: (1) the other ~10,800 sites stay UNTAGGED until the owner says so (by hand that is ~7x the 0.9M tokens, so decide on that, or an API key later); (2) 42 site names are mojibake in the DB (20 are staff picks, e.g. "DrÃ´le de Monsieur", "XXIX â€“ Twenty Nine NYC"): an old import encoding bug, worth a fix script; (3) step 4 refresh fixes from the 11-11 entry (blocklist table, cron overrides the 12 h limit, split slice 3, replace Land-book / Admire The Web); (4) add style words to showcase_search_synonyms if searches like "dark minimal" should rank by tags more; (5) the earlier owner decisions (backup copy off disk, PC job) still stand. Not run this session: `pnpm build` (no app code changed).
- No background jobs running. Owner rule: save progress after every task; after a clear, "continue" => brief from this entry.

### Resume here (2026-11-22, owner said "do em all" for the 4 open items; 1-3 DONE, 4 in progress)
- (1) Mojibake names fixed: 80 rows (not 42; a wider pattern) re-decoded cp1252->utf8 via tmp/moj-fix.py (gitignored); "AÐRK" x3 set by hand, "wolftone chambers" cleaned. Xavier Cussó: the live staff pick got the right name, its hidden duplicate was renamed "Xavier Cussó (dup)". 0 mojibake left.
- (3 of old list, step 4 refresh fixes) DONE and deployed: migration 20261122000100 (table showcase_blocklist(name,url,reason); add_showcase_entries skips matches by lower(url) or lower(name)); function: header `x-refresh-cron` => only a 1 h limit (manual calls keep 12 h, so manual runs no longer make cron skip); SLICES 6 -> 7 (slice 3 split); Admire The Web listing moved to sitemap-inspiration.xml (sitemap.xml is now an index) => 30 read. Land-book reads fine again (kept). Cron re-scheduled with 7 jobs (0..6, header set). Deploy needs the full CLI login: run from C:\Projects (no .env.local): `.\ref-index\node_modules\.bin\supabase functions deploy showcase-refresh --no-verify-jwt --use-api --workdir C:/Projects/ref-index --project-ref kolzsxfgqodulzteocnd`. Verified live: slice 4 (Admire 30 read, 15 items added) and slice 6 (FWA off) ran. To block a site: insert into showcase_blocklist (url, reason).
- (4 old list) DONE: migration 20261122000200: style tag match scores 30 (was 18) in search_showcase + a few more style words. "dark minimal" still 259 results, name-prefix matches first. Both migrations applied with `db query` and marked with `migration repair`. Cache cleared.
- (5 old list) IN PROGRESS: tagging the other untagged sites by hand (same method as the 1,494).
- Owner decisions (2026-11-22): docs/oracle removed from the repo (still on disk, untracked). Haiku for the tagging ONLY if a pilot shows no risk (near-identical to Sonnet); otherwise Sonnet. Model rule stays Sonnet for everything else.
- Tagging job state: `node tmp/ai-categorize/prep-sheets2.mjs` (gitignored; run from C:\Projects\ref-index, takes ~10 min) builds tmp/ai-categorize/manual2/: items.tsv (10,796 untagged listed sites with a thumb, no staff_pick filter, n<TAB>id<TAB>name<TAB>url) and sheets/sheet-NNN.jpg (6 per sheet, ~1,800; sheet S = items (S-1)*6+1..S*6). If sheets/ has fewer than 1,799 files after a clear, re-run it (items.tsv is rewritten from the live DB, so the n numbers may shift: only keep answers made AFTER the last run). `tmp/ai-categorize/manual-build2.mjs <N files>` joins manual2/answers-NN.tsv to items.tsv and writes tmp/ai-categorize/styles2.sql (not yet tested; copy of manual/build-styles.mjs).
- Next: (a) Haiku pilot: 1 subagent (model haiku) tags sheets 1-25 of the OLD set (tmp/ai-categorize/manual/sheets, items 1-150) and compare with manual/answers-01.tsv (Sonnet): dark/light, colour, layout agreement; (b) pick the model; (c) ~72 subagents x 150 items (25 sheets each) writing manual2/answers-NN.tsv (`n<TAB>tag,tag`, tags from src/lib/styles.ts: max style 2, layout 2, colour 3, always dark or light), 10 at a time; (d) build, apply with `supabase db query --linked -f tmp/ai-categorize/styles2.sql`, verify counts, clear cache (`node --env-file=.env.local scripts/clear-cache.ts`), commit, push, new Resume entry.
- Haiku pilot DONE (150 sites vs Sonnet answers-01): dark/light 89% same, layout 56%, style 33% exact (jaccard .56), colour 62%. NOT safe => ALL tagging runs on Sonnet. 1,800 sheets built OK (0 failed), items.tsv has 10,796 rows. Subagent file NN (1..72) covers items (NN-1)*150+1..NN*150, sheets (NN-1)*25+1..NN*25 in tmp/ai-categorize/manual2/, writes manual2/answers-NN.tsv (NN=72 has 146 items). Check which answers files exist and have the right line count; re-run only missing ones.
- Tagging STOPPED 2026-11-22 (owner: it used too much usage; hit the 5-hour limit). Sonnet subagents wrote manual2/answers-NN.tsv. DONE (150 lines each): 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 48 50 51 52 53 54 55 56 57 58 60. TODO (missing or partial, rerun from scratch, delete the partial file first): 47 49 59 61 62 63 64 65 66 67 68 69 70 71 72. Nothing applied to the DB yet. Do NOT launch more agents unless the owner says so; he wants low usage. Option: apply the finished files only (build-styles for manual2 handles missing files if edited to skip them), leave the rest untagged.
- Tagging step 1 DONE 2026-11-23: applied 57 finished manual2 answer files (8,550 items) via styles2.sql; DB verified (8,550 rows with styles_checked_at in last hour), cache cleared. manual-build2.mjs now skips missing files, writes rows only for answered items (import path fixed to ../../src). 70 items had no dark/light: defaulted to light (dark if neon/futuristic). 1 unknown tag ("yellow", n=7951) dropped. Remaining TODO: files 47 49 59 61-72 (3 agents at a time), then rebuild, apply, verify, clear cache, commit, push.
- Resume 2026-11-23 FINAL: tagging complete. Files 47 49 59 61-72 tagged by Sonnet agents (12 in parallel on owner's OK). Agent for file 61 first tagged the wrong items (8641-8790), caught by a range check, deleted and redone (9001-9150). All answers files range-checked. Rebuilt and applied styles2.sql: 10,796 of 10,797 items tagged (DB verified: 10,796 rows with dark/light), cache cleared. 79 items had no dark/light, defaulted to light (dark if neon/futuristic). 1 item (n=7951) had unknown tag "yellow", dropped. 1 item has no screenshot, left untagged. Nothing left TODO for tagging.
- Live check 2026-11-23: ref-index.vercel.app ?view=all shows new style counts (12,538 sites; Dark 4,400 + Light 7,903 = 12,303, so ~235 live sites have no dark/light tag, not in manual2). Tagging task closed. Next: optional spot-check of the 79 defaulted dark/light items; otherwise next item in docs/sessions.md.

### Resume here (2026-11-24, agent-readable data: DONE, committed, not yet deployed/verified live)
- Added `GET /references.json` (src/app/references.json/route.ts): every live listed site with a url (12,307; matches the "all" view minus url-less entries) as `{id,name,url,page,medium,styles,categories,staff_pick,image}`; no gallery names (internal). Cached 24 h via unstable_cache + SHOWCASE_TAG (so scripts/clear-cache.ts refreshes it), CORS open. Local test: 12,307 items, 0 duplicate ids, 0 without image, 12,290 have style tags (17 untagged).
- Added `public/llms.txt` (what the site is, the dump + /showcase.json search API, field and tag lists). Proxy matcher now skips references.json and llms.txt. src/lib/db/types.ts got the missing `styles` / `styles_checked_at` columns. typecheck, lint (warnings only) and build pass.
- Likely answer to open item (a): the ~235 "no dark/light" sites in the 12,538 count are probably the url-less entries (12,538 - 12,307 = 231), not untagged live sites. Not yet confirmed with a DB count.
- Next: push, deploy (Vercel), check https://ref-index.vercel.app/references.json and /llms.txt live. Optional later: MCP server wrapping the search API, per-item descriptions (token-heavy, skipped on purpose). Still open: (b) spot-check 79 defaulted items; (c) next item in docs/sessions.md. Note: `pnpm build` printed a Next.js security-upgrade nudge; owner has not been asked yet.

- Live check (2026-11-25): https://ref-index.vercel.app/references.json = 200 application/json, 12,318 items (up from 12,307 locally: the refresh cron added sites since), 12,318 unique ids, 0 duplicates. /llms.txt = 200 text/plain, content as expected. The b79a397 deploy is live. Still open: (a) confirm ~235 "no dark/light" sites are url-less entries, (b) spot-check 79 defaulted items, (c) next item in docs/sessions.md, (d) Next.js security upgrade nudge from pnpm build.

### Resume here (2026-11-25, a-d done)
- (a) Confirmed by DB count: 274 listed url-less entries, all without dark/light (they are the gap in the 12,538 count); 28 sites with a url also lack dark/light (added by the refresh cron after the tagging, 302 with no styles in all).
- (b) The 79 defaulted dark/light items: 24 had dark/light in the agent's answer but it was cut by the colour-group cap in manual-build2.mjs (mode shares the cap of 3); applied those. The other 55 were judged by eye from 4 mosaics (tmp/ai-categorize/mosaic-N.jpg). Result: 32 dark, 47 light, applied via tmp/ai-categorize/fix-dl.sql; cache cleared. Note: 13 sites carry both dark and light from the earlier passes (not touched). Bug to remember if re-running manual-build2.mjs: dark/light can be dropped by the cap.
- (c) docs/sessions.md: every session is done; the only open items are the 4/5 checks (library grid with 200 screens, tagging UI in a signed-in browser). They need a signed-in browser, so not done here.
- (d) Upgraded next and eslint-config-next 16.4.3 -> 16.4.6 (latest); typecheck and build pass.
- Open: the 28 url sites with no dark/light, the 13 with both, and the sessions.md signed-in checks.
- (2026-11-25) Fixed the last dark/light gaps: 13 sites that carried both now have one (judged by eye); 28 untagged url sites tagged by hand from mosaics (style, layout, colour, mode). DB: every listed site with a url has exactly one of dark/light (dark 4,427 + light 7,891 = 12,318); 274 url-less entries stay untagged. Cache cleared. Scripts in tmp/ai-categorize (gitignored): apply41.mjs, fix-dl.mjs.

### Resume here (2026-11-25, curation plan agreed with the owner; nothing hidden yet)
- Decision: shrink the public set to the best ~300-500 sites. Hide (status 'hidden'), never delete; add to showcase_blocklist anything that must not come back from the cron. Owner: "even 1,000 is too much"; he wants only the best, each with many screenshots.
- Added scope (owner): for each kept site, a design.md (palette, type, layout, motion, what makes it good, in plain words) plus more facts about the site, and a documented way for AI agents to connect (extend /llms.txt and /references.json; consider an MCP server or per-site /site/[id].md).
- Numbers (staff picks = 1,494): gallery_count is 2 for 1,057, 3 for 352, 4 for 73, 5+ for 12 (every staff pick has 2+). gallery_count>=3 = 437 sites; of those with also 3+ detail pages, no share-image thumb and no AI flag = 223. Detail screenshots: 125 staff picks have none, 286 full-page only, 336 have 1-2 inner pages, 747 have 3+.
- Plan: (1) shortlist = staff picks with gallery_count>=3 (437) plus any 2-gallery pick that is visually standout; (2) I judge by eye from 16-per-image mosaics for visual quality and variety (not 30 look-alike minimal portfolios), owner approves the final list; (3) hide everything else in one update, clear cache; (4) capture inner pages only for the final set (scripts/capture-details.ts); (5) write design.md per site (from screenshots) and extend the agent endpoints; (6) update /llms.txt and /references.json counts.
- Open question for the owner: final size (300 vs ~437), and whether design.md should be a field in the JSON, a per-site file, or both.
- (2026-11-25) Competitor look (homepages only): Mobbin = 600,000+ screens, tabs Apps / Sites / Screens / Flows / Animations / UI Elements, MCP + AI research on paid plans. Refero = screens, flows, UX patterns, UI elements, sites by category, "research mode" (describe a task, get references + reasoning), MCP + Figma plugin, paid Pro. Both browse by page type, flow, pattern, element, and sell agent access. Owner intent: the free version of these. Our edge to build: free, curated, design.md per entry, free agent access. Open: do we keep only sites, or also screens/flows by type and pattern.
- (2026-11-25) Owner decision: NO MCP (slow, expensive). Agent access = plain URLs and files: better /llms.txt, per-site /site/[id].md (design.md + facts), small search results via /showcase.json filters, and one downloadable bundle of all design.md files. Direction chosen: curated sites broken into screens by page type and pattern (Mobbin/Refero-like but free). Order: curate (437 shortlist, by eye) -> capture inner pages -> tag pages by type -> design.md + endpoints.
- (2026-11-25) Curation pass 1 DONE (nothing hidden yet): the 437 staff picks with 3+ galleries judged by eye from mosaics (tmp/ai-categorize/s437-N.jpg, ordinals in short437.json). Cut 107 (text-only or blank pages, App Store listings, cookie/modal-blocked captures, bland or duplicate sites). Keepers: 330, listed in docs/curation-shortlist.tsv (id, name, url, galleries) for the owner to approve. Next: owner reviews the list; then hide everything else (status 'hidden') in one update, clear cache; then capture inner pages for the 330 (scripts/capture-details.ts), tag pages by type, write design.md + per-site /site/[id].md.
- (2026-11-25) HIDDEN the rest: owner approved the 330. showcase_items now 330 listed, 22,206 hidden (nothing deleted; reverse with an update of status). Refresh cron cannot re-list them (add_showcase_entries is on conflict do nothing). Cache cleared; live /references.json = 330 items. To restore a site: update showcase_items set status='listed' where id=...; hide.sql in tmp/ai-categorize (gitignored). Next: capture inner pages for the 330 (scripts/capture-details.ts), tag pages by type, then design.md and per-site /site/[id].md, bundle, /llms.txt update. The 11 other 2-gallery picks that stand out can be added later.

### Resume here (2026-11-25, curated down to 330 sites; hidden the rest)
- Done today: live check of /references.json and /llms.txt; dark/light fixed for all url sites (every listed site has exactly one); Next.js 16.4.6; owner decided to curate hard (Mobbin/Refero-like but free, NO MCP); 437 staff picks with 3+ galleries judged by eye, 330 kept (docs/curation-shortlist.tsv); all others hidden (330 listed, 22,206 hidden, reversible); cache cleared; live /references.json = 330.
- Next, in order: (1) capture inner pages for the 330 with scripts/capture-details.ts (many have none or full-page only: read the script first, run in background, no polling); (2) tag each page by page type and pattern (Mobbin/Refero-style taxonomy: landing, pricing, about, case study, ...), plan the schema first; (3) write a design.md per site from the screenshots (palette, type, layout, motion, why it works) and per-site /site/[id].md; (4) one downloadable bundle of all design.md files; (5) update /llms.txt and /references.json (counts, new fields); (6) tag/page-type filters in the UI.
- Rules: Sonnet only, at most 3 subagents at once, don't poll, save progress and commit/push after each task. Temporary scripts and mosaics live in tmp/ai-categorize (gitignored).

### Resume here (2026-11-25, inner pages captured for the 330)
- Ran scripts/capture-details.ts on the 102 of the 330 with no inner pages (72 full-page only, 30 with no details): `--ids tmp/inner/ids-none.txt --out tmp/showcase-details-v4/batch-1 --prefix v4`. 93 captured, 9 failed (4 dead domains, 2 screenshot timeouts, 403, 522, 1 blank). Uploaded to Cloudflare Pages (137 files) and recorded in showcase_items.details.
- Result for the 330 (inner pages per site): 3+ = 181 (was 168), 2 = 38, 1 = 29, 0 = 78 (74 captured full-page only, 4 with no details: the failed ones). So only 181 of 330 have 3+ inner pages; the 78 with none are mostly single-page or JS-only sites whose links the script does not find.
- Scripts: tmp/inner/count.mjs (counts pages for the shortlist, gitignored). Next: plan page-type tagging (schema first), ask the owner before building; then decide about the 149 sites under 3 pages (retry with different link rules, or accept).

### Resume here (2026-11-25, page-type tagging built and applied)
- Migration 20261125000100_showcase_pages.sql (applied, history repaired): table showcase_pages (item_id, position 0 = home, path, url, title, page_type check list of 19 types, patterns text[], tagged_at); public read. Backfilled from showcase_items.details: 974 rows over 326 listed sites (326 homes typed 'home', 648 inner pages).
- Tagged all 648 inner pages by eye (3 Sonnet agents, 33 mosaic sheets in tmp/inner/sheets); applied via tmp/inner/apply.mjs. 0 untagged. Pattern list: hero-video, big-type, grid, horizontal-scroll, sticky-nav, split-screen, marquee, full-bleed-image, carousel, editorial-layout, dark-mode, illustration, 3d-webgl, minimal. Home pages have no patterns yet.
- Note: backfill covered 326 of 330 listed (4 have no details). Tags are first-pass by eye from top-of-page crops: expect some 'about'/'other' misfiles.
- Next: design.md per site + /site/[id].md; bundle; update /llms.txt and /references.json; page-type filter in the UI (+ expose pages in /showcase.json); decide on the 149 sites under 3 pages.

### Resume here (2026-11-25, page-type filter and API exposure built; not yet deployed)
- New: src/lib/page-types.ts (19 page types, 14 patterns), listShowcasePages / getPageTypeCounts in src/lib/db/showcase.ts (+ cached versions), /pages (browse by page type and pattern, filters in the URL, 48 per page, "Show more"), /pages.json (type, pattern, offset; 100 per page, CORS open), references.json now has `pages` per site (home first: type, patterns, title, url, image; 974 pages over 326 sites; cache key bumped to references-dump-v2), site detail shows the page type next to each inner page title, home page links to /pages, public/llms.txt documents it all, proxy matcher skips pages.json.
- Verified locally on a production build: /pages.json?type=pricing = 16, ?pattern=big-type = 203, references.json 330 items / 326 with pages / 974 pages, /pages chips and images render, site page shows types. typecheck and build pass; lint warnings only.
- Open: push triggers the Vercel deploy; check https://ref-index.vercel.app/pages.json live. llms.txt tagline still says "thousands of sites" (now 330): fix when the copy is revisited. Pattern tags on home pages are not set. Next: design.md per site + /site/[id].md, bundle, 149 sites under 3 pages.

### Resume here (2026-11-25, live check of pages.json / references.json passed)
- Live on https://ref-index.vercel.app (deploy done): /references.json = 330 items, 326 with the new `pages` field, 974 pages in all. /pages.json = total 974 (returns 100 per call by default); ?type=pricing = 16; ?pattern=big-type = 203 (100 returned, capped). All match the local production build.
- Open: llms.txt tagline still says "thousands of sites"; home pages have no pattern tags.
- Next, owner to pick: (a) design.md per site + /site/[id].md + downloadable bundle (+ update /llms.txt and /references.json), or (b) retry inner-page capture for the 149 sites with fewer than 3 inner pages using looser link rules. Plan the pick and ask before building.

### Resume here (2026-11-26, loose inner-page capture done; new pages not yet tagged)
- Option (b) chosen. New scripts/capture-inner-loose.ts (tops up sites under 3 inner pages: 2 path segments per section, same-site subdomains, sitemap, clicks on non-link nav, contact only as last resort, 12 candidates, longer waits; skips /#section links and legal pages) and scripts/inner-loose-sql.ts (appends to details.pages and adds untagged showcase_pages rows).
- Ran on 145 of the 149 (4 have no details). 139 OK, 63 sites gained pages, 96 new pages (prefix v5, Cloudflare Pages). Inner pages per site for the 330: 3+ = 237 (was 181), 0 = 65 (was 78), 1 = 15, 2 = 9, no details = 4. The rest are single-page or JS-only sites; accepted.
- DB: showcase_pages 1,070 rows, 96 untagged (position > 0). Next: tag the 96 by eye (tmp/inner/mosaic.mjs builds sheets of untagged; apply like tmp/inner/apply.mjs), clear cache, check /pages.json live, then option (a): design.md per site + /site/[id].md + bundle.

### Resume here (2026-11-26, option (b) finished: new pages tagged and live)
- All 96 new inner pages tagged by eye (Sonnet agents on mosaic sheets; sheet 1 re-tagged after its images were found missing). showcase_pages = 1,070 rows, 0 untagged; cache cleared; live /pages.json total 1,070, /references.json 330 sites. Sites with 3+ inner pages: 237 (was 181 before option (b)); none: 69 (65 full-page only + 4 with no details), accepted as single-page or JS-only.
- Lesson: scripts/cdn-sync.ts drops files the database does not reference yet. Record a batch in the DB (inner-loose-sql / showcase-details-sql) BEFORE the next cdn-sync, or re-run `cdn-sync --add <old batch>` afterwards. (The v5 trial batch was dropped by the second upload and re-added.) Also `tail` hides mosaic.mjs "fail" lines: grep -c fail.
- Open: llms.txt tagline still says "thousands of sites"; home pages have no pattern tags.
- Next: option (a): design.md per site + /site/[id].md + downloadable bundle; update /llms.txt and /references.json. Plan it and ask the owner before building.

### Resume here (2026-11-26, design.md pilot passed; writing the rest)
- Option (a) in progress. Migration 20261126000100 (showcase_designs: item_id, design_md, facts jsonb, facts_at, generated_at; public read) applied. scripts/extract-facts.ts + facts-sql.ts measured fonts, colours, dominant palette, meta, platform hints for 330 sites (322 ok; 8 failed: 4 dead domains, 4 HTTP errors); facts stored in showcase_designs.
- Contact sheets (home + up to 4 inner pages) for 326 sites, batches of 10 (33 batches) in tmp/designs (gitignored: sheets.mjs, brief.md, check.mjs, batches/, out/). Pilot b01-b03 (30 sites): format checks pass, two notes checked against screenshots and facts (accurate; eye-read colours flagged as approx). Remaining b04-b33 are written by Sonnet agents, 3 at a time; outputs in tmp/designs/out/bNN.json, validated with node tmp/designs/check.mjs.
- Next: apply design_md + home_patterns to the DB (design_md, generated_at; home pattern tags into showcase_pages position 0), endpoints (/site/[id].md via rewrite, /designs.md, /designs.zip, design link in /references.json), llms.txt, site page block, deploy.
- Scrolltide (scrolltide.co): owner shared it; it is a paid prompt/template library, not a site for the directory. Asked what they want from it; no answer yet.

### Resume here (2026-11-26, design notes written and in the DB)
- All 33 batches written by Sonnet agents (3 at a time) and applied with scripts/designs-sql.ts: showcase_designs has design_md and facts for all 330 sites (5 are short "No screenshots captured" notes: dead or blocked sites); home-page patterns set on 326 showcase_pages position-0 rows. Notes are first-pass: some hex colours are eye-read and marked "approximate".
- Next: endpoints (/site/[id].md via next.config rewrite to a route, /designs.md, /designs.zip, design link and key facts in /references.json), llms.txt rewrite (330 sites, new endpoints), design block on the site page, deploy, check live.

### Resume here (2026-11-26, design endpoints built; deploying)
- Built: src/lib/db/designs.ts (condenseFacts, per-site Markdown, cached design list); /site/{id}.md (next.config rewrite -> /site/[id]/md route; 404 for unknown ids); /designs.md (all notes, 330); /designs.zip (fflate; 330 notes + README index, ~400 KB); /references.json now has `design` and `facts` (fonts, palette, built_with) per site (cache key v3); "Design notes" section on /site/[id] (swatches, link to the Markdown); proxy matcher skips .md, designs.md, designs.zip; showcase_designs added to src/lib/db/types.ts by hand; public/llms.txt rewritten (330 sites, new endpoints and fields, home patterns now tagged).
- Verified locally on a production build: all routes return the right content, the site page renders (checked in the browser pane, no console errors). typecheck and build pass; lint warnings only (from tmp scripts).
- Next: push triggers the Vercel deploy; check /site/{id}.md, /designs.md, /designs.zip, /references.json live; then clear the cache. Scrolltide (scrolltide.co) question to the owner is still unanswered.

### Resume here (2026-11-26, option (a) done and live)
- Checked live at https://ref-index.vercel.app after the deploy: /site/{id}.md 200 (text/markdown), unknown id 404, /designs.md 200 with 330 notes, /designs.zip 200 (331 files: 330 notes + README), /llms.txt rewritten, /references.json 330 items with `design` and `facts` on all 330. Not checked live in a browser (checked locally: site page Design notes section renders, no console errors).
- Open: design notes are first-pass (5 are short "No screenshots captured" notes; eye-read hex colours marked "approximate"); the 69 sites with no inner pages stay as they are; the 8 sites whose facts failed (4 dead domains, 4 HTTP errors) have notes from screenshots only. Owner has not answered what to do with scrolltide.co (a paid prompt/template library, not a showcase site).
- Ideas not started: per-site "built with" filter; add design-note search to /showcase.json; refresh facts/notes when the daily cron changes a site; retry dead sites (hide them?).

### Resume here (2026-11-26, session cleared; everything saved)
- State: 330 curated sites live with full home capture, tagged inner pages (1,070 pages; 237 sites have 3+ inner pages, 69 have none), home and inner patterns, measured facts and a design note each. Endpoints live and checked: /references.json (with `pages`, `design`, `facts`), /pages.json, /site/{id}.md, /designs.md, /designs.zip, /llms.txt. Site page has a Design notes section. All committed and pushed; nothing in flight.
- Decision: scrolltide.co dropped by the owner (not a directory site, no follow-up). Nothing to do.
- Known gaps: notes are first-pass (5 short "No screenshots captured" notes; eye-read hex marked "approximate"); 8 sites failed facts (4 dead domains, 4 HTTP errors); site page Design notes checked only locally in a browser, live checked via endpoints.
- Lessons: cdn-sync drops files the DB does not reference yet (record the batch first); `tail` hides mosaic.mjs "fail" lines (grep -c fail); Git Bash /tmp is not visible to node on Windows (use tmp/ in the repo).
- Ideas, none started: "Copy as prompt" button/`?prompt` built from a design note; design-note search in /showcase.json; refresh facts and notes when the daily cron changes a site; hide or retry the dead domains; second-pass review of notes (colours read by eye).
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task. Scratch work in tmp/ (gitignored).

### Google Cloud billing (2026-11-26)
- Google emailed that billing account "My Billing Account" (014F83-C64DFB-E17698) is past due (expired card). Spend was Rp0 over 30 days. Ref Index (ref-index) only uses Google Cloud for the Google OAuth sign-in client, which is free.
- Disabled billing on the ref-index project only (done in the Cloud console). Three other projects still use that account. Not yet re-tested: Google sign-in on the live site. If it breaks, re-link billing to the project.

### Copy as prompt (2026-11-26)
- Shipped: `/site/{id}.md?prompt` returns the design note wrapped as a style-brief prompt for a coding agent (renderSitePrompt in src/lib/db/designs.ts: don't copy text/brand/images, note, screenshot links, first-pass caveat). "Copy as prompt" button next to "Markdown version" on the site page (copy-prompt-button.tsx; falls back to execCommand when the Clipboard API is refused). Mentioned in /llms.txt.
- Checked locally: endpoint output, button copies and shows "Copied". The in-app browser pane denies the Clipboard API, so only the fallback path was exercised; the Clipboard API path is unverified. Live check after deploy still to do.
- Next: second-pass review of the design notes.

### Second-pass review: colours (2026-11-26)
- The 39 eye-read ("approximate") colour lines in 36 notes were checked against the real pixels of each site's captures (home + inner pages, 5-bit colour buckets, nearest bucket to the guess). 29 lines had a real colour within distance 30: hex replaced with the measured one, labelled "measured from the screenshot". 10 had none (small or anti-aliased accents, or a wrong guess): kept, relabelled "eye-read guess, not found in the captures". No "approximate" is left in showcase_designs. Scripts in tmp/review (gitignored: colors.mjs, apply-colors.mjs).
- Failed-facts sites (8): the 4 dead domains (Flashform, Flecto, Mirage Festival, Admir Hadzic) still do not resolve; Iceberg (402), Collage (522) and Amrit Palace (403) still block. Left listed; hiding them is the owner's call.

### Second-pass review: recaptures (2026-11-26, done)
- Recaptured the 3 short-note sites that answer again (prefix v6, tmp/showcase-details-v6): Medusmo captured (home only; uploaded, recorded, home row tagged hero-video/big-type/full-bleed-image/grid/minimal, note rewritten from the screenshot); Grids still 429 for the browser; Union screenshot timed out. Cache cleared; live checked: /site/{id}.md?prompt 200, Copy as prompt button on the site page, no "approximate" or "No screenshots" left for Medusmo in /designs.md.
- Still short notes (4): Admir Hadzic and Mirage Festival (dead domains), Grids (429), Union (timeout; retry later). Other dead or blocked sites unchanged: Flashform, Flecto (dead), Iceberg 402, Collage 522, Amrit Palace 403.
- Open for the owner: hide the dead/blocked sites? Not done. Clipboard API path of the copy button unverified (only the fallback was tested).

### Cleanup (2026-11-26)
- Removed docs/oracle (Oracle VM setup, committed by mistake earlier). Hidden the 4 dead domains (Flashform, Flecto, Mirage Festival, Admir Hadzic; status 'hidden', reverse with an update). Kept listed the 3 bot-blocked sites (Iceberg 402, Collage 522, Amrit Palace 403). Curated set with notes: 326 (llms.txt updated). Cache cleared.
- OPEN: the daily cron (03:00 UTC) listed 20 new sites today, none staff picks, none with notes, details or tags (showcase_items listed = 346, references.json = 337). Decide: hide them to keep the curated set, or curate/capture/write notes for them.

### Screenshot quality scan (2026-11-26)
- Scanned all 1,067 listed page images (tmp/review/scan.mjs, scan.json; mosaic.mjs makes eye-check sheets). Looked at the 6 worst homes by eye (This, Nine Sixty, Flying Papers, Andre Ribeiro, Canvas, Oryzo AI): real defect. The 10,240px "full page" shows only the first screen, then flat colour, because content reveals on scroll or is JS-driven (loader, Lenis, WebGL).
- Counts (heuristic, noisy, solid-colour sections inflate it): 67 homes with a blank band of 900+ CSS px; 57 inner pages mostly blank; 39 near-flat images; 87 homes only 640px tall (single-screen sites, probably fine). "This" is a black screen with only a nav. Not fixed yet.
- Proposed fix, in order: (1) trim the trailing blank from home captures (no recapture); (2) recapture the flagged homes and inner pages after scrolling through the page to trigger reveals, review by eye in mosaics; (3) drop pages that stay blank; rewrite notes that describe the empty parts. Notes mention layout from these captures, so notes for the changed sites need a re-check.

### Resume here (2026-11-26, session cleared; everything saved)
- State: 326 curated sites with notes live (4 dead domains hidden). Copy as prompt shipped (`/site/{id}.md?prompt` plus button on the site page; only the fallback copy path was tested, the Clipboard API path is untested). Eye-read colours in the notes are now measured or labelled. Medusmo recaptured and rewritten. All committed and pushed, nothing in flight. Google Cloud billing was unlinked from the ref-index project (Google sign-in confirmed working by the owner).
- OPEN decisions for the owner: (1) 20 new sites listed by the daily cron at 03:00 UTC on 2026-11-26, none curated (no notes, details or tags). Recommendation: hide them, and change the refresh to add new sites as hidden/pending. Not done. (2) Hide the 3 bot-blocked sites (Iceberg 402, Collage 522, Amrit Palace 403)? Left listed.
- NEXT (recommended, awaiting a go): fix screenshot quality. Scan found about 67 home captures with a large blank band (content revealed on scroll or built by script) and 57 mostly-blank inner pages; the 6 worst were checked by eye and are real defects. Plan: (1) trim the blank tail from home captures; (2) recapture flagged homes/inner pages after scrolling through the page, then review by eye in mosaics (tmp/review/mosaic.mjs, up to 3 Sonnet reviewers); (3) drop pages that stay blank; re-check notes of changed sites. Scan files are in tmp/review (gitignored, still on disk: scan.mjs, scan.json, mosaic.mjs, colors.mjs); rerun scan.mjs after refetching pages.json (11 pages, offset 0-1000) and listed.txt if needed.
- Still short notes (4): Admir Hadzic, Mirage Festival (dead, hidden), Grids (429), Union (screenshot timeout; retry with scripts/capture-details.ts --ids ... --prefix v7).
- Lessons: the browser pane denies the Clipboard API; `git add -A <dir>` picks up unrelated untracked files, so add named files; cdn-sync order in scripts/capture-details.sh (cdn-sync --add, then showcase-details-sql, then db query); clear cache with node --env-file=.env.local scripts/clear-cache.ts https://ref-index.vercel.app.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### New sites start hidden (2026-11-27)
- Hid the 20 sites the daily cron listed on 2026-11-26 (none curated). Listed is back to 326. Migration 20261127000100 changes add_showcase_entries so new sites from the refresh are inserted with status 'hidden' (existing items keep their status). Applied with db push, cache cleared.
- To curate a new site later: capture, tag, write the note, then set status 'listed' with the curation action.
- Kept listed: Iceberg 402, Collage 522, Amrit Palace 403 (owner's call).
- Next: screenshot-quality fix (1: trim blank tails; 2: recapture after scrolling, eye review; 3: drop blank pages, re-check notes).

### Screenshot fix, step 1: trimmed blank tails (2026-11-27)
- Trimmed 45 of 324 home captures whose flat blank tail was 400+ CSS px (median 3,090 px cut; keeps 80 CSS px under the last content; min 1280 px tall). New files at img/details/t1/<id>/full.webp (new path because Pages caches files for a year); details.full, details.fullHeight and the position-0 showcase_pages row point at them. Originals untouched in the mirror. Sampled 8 by eye: content kept, only flat tail gone. Uploaded, recorded, cache cleared, /pages.json shows the t1 paths.
- Script: tmp/trim.mjs (dry run, `--write` makes files and tmp/trim.sql). Stored fullHeight is in 1280-wide CSS px (image px / 1.6).
- Not fixed: pages that show only their first screen then flat colour in the middle, and blank inner pages. That is step 2 (recapture after scrolling). Notes for the 45 trimmed sites are unchanged; they describe content that is still there.

### Screenshot fix, step 2: scroll recapture (2026-11-27)
- New scripts/recapture-scroll.ts: scrolls with real mouse-wheel events, one screenshot per screen, stitched; fixed bars hidden after the first screen (homes up to 8 screens; inner pages first 2 screens). Targets: 73 flagged homes (blank band 900+ CSS px or trimmed) and 85 flagged inner pages from the scan. Result: 69 homes and 82 inner pages captured (failed: Iceberg 402, Collage 522, a bot check, 404/403 and 2 blank).
- Compared each retake to the current image (blank-row measure), then eye-checked before/after sheets for the 39 homes and 26 inner pages that measured better. Adopted 18 homes and 25 inner pages (prefix s1: img/details/s1/<id>/{full,page-N}.webp); rejected the rest where the retake was shorter, lost content or looked the same (e.g. Capitolium, Bold Flavor, Monolith, Titan). Uploaded, db records and details.pages updated, cache cleared. Inner retakes are 2 screens tall; the site page crops them to 16:10 from the top.
- Still bad (retake did not fix): sites that stay flat after the hero (Noomo, Stone and Style, Capitolium, scroll-jacked or WebGL pages). Scratch in tmp/ (compare.json, adopt.sql, sheets/).
- Next (step 3): drop pages that stay blank, re-check notes for the sites whose images changed (18 homes, inner-page changes), then live check.

### Screenshot fix, step 3: blank pages and notes (2026-11-27)
- Rescanned all listed page images. Dropped 8 inner pages that stayed empty or were only a loader, a "0%" counter or a password-reset form (rows deleted from showcase_pages and removed from details.pages; pages 1,071 -> 1,063; positions now have gaps, which is fine since they only order). Kept 13 other low-detail pages that are legitimately minimal.
- Re-checked the notes of the 18 homes whose capture changed: 3 Sonnet subagents (6 sites each) compared each note with the new capture, rewrote layout/motion text and home patterns where the capture contradicted it (all 18 changed), checked sections and pattern tags, applied with scripts/designs-sql.ts (tmp/designs/recheck). Notes for the 25 sites with only inner-page retakes were not rewritten (notes cover the home capture).
- Live: /designs.md and DB show the new notes; /site/{id}.md is edge-cached up to an hour (s-maxage=3600) that clear-cache.ts does not clear, so it updates by itself.
- Still weak homes (retake did not fix, left as is, owner's call to hide or retry): 6 homes that are a loader or black screen (31e99ecc, 321b9c38, 60771439, 8b2b04f0, aff9a727, ce39c030), plus scroll-jacked/WebGL sites such as Noomo and Stone and Style. Production Portugal's home is really one screen tall.

### Hid 6 blank homes (2026-11-28)
- Owner chose to hide the 6 homes whose capture is still a loader or black screen: Pollen, This, Only, Martin Laxenaire - Portfolio, IAD Lab, Stripe Press (status 'hidden'; reverse with an update). Listed is now 320. Cache cleared. Notes stay in showcase_designs.
- Next ideas, none started: retry these six with a longer wait or different capture; scroll-jacked sites (Noomo, Stone and Style) still flat after the hero.

### Resume here (2026-11-28, everything saved)
- State: 320 listed curated sites with notes. The 20 uncurated cron sites are hidden and the daily refresh now adds new sites as hidden (migration 20261127000100). Screenshot fix done: 45 home tails trimmed (t1), 18 homes and 25 inner pages recaptured with wheel scroll (s1, scripts/recapture-scroll.ts), 8 blank inner pages dropped, notes rewritten for the 18 changed homes. 6 blank homes hidden (Pollen, This, Only, Martin Laxenaire, IAD Lab, Stripe Press). Iceberg, Collage, Amrit Palace stay listed (owner's call). All committed and pushed, nothing in flight.
- Open: scroll-jacked/WebGL sites still flat after the hero (Noomo, Stone and Style); the 6 hidden homes could be retried with a longer wait; Grids (429) and Union (timeout) still have short notes; notes for the 25 inner-only-recaptured sites were not rewritten; Clipboard API path of Copy as prompt untested; /site/{id}.md is edge-cached up to an hour (clear-cache.ts does not clear it).
- Lessons: node cannot spawn node_modules/.bin/supabase directly on Windows (run it from bash and read the output file); new image paths are needed for any changed capture (Pages caches a year); a command with several heredocs plus node -e quoting can fail to parse as a whole, so write scripts to files.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Agent discoverability (2026-11-29)
- Shipped: homepage "For AI agents" details block (3-step recipe), head alternate links to /llms.txt and /showcase.json (layout metadata), "Quick start" section at the top of public/llms.txt, and docs/use-openrefs-in-a-project.md (CLAUDE.md snippet for other projects). No new endpoint: /showcase.json already was the search API.
- Checked: typecheck and build pass; changed files lint clean (lint errors are only in old tmp/ scripts); block and head links confirmed in the served HTML.
- Next: pending issues in order: 6 hidden homes, Grids/Union notes, 25 inner-only notes, Clipboard test, flat scroll-jacked sites (report options first).

### Retry of the 6 hidden homes (2026-11-29)
- Added --wait <ms> to scripts/recapture-scroll.ts (extra wait after load). Retried the six with --wait 12000 (prefix h6, files in tmp/rescroll/hidden6, sheet.png). Nothing adopted, all six stay hidden.
- Result: Only = good hero but one screen tall (best candidate to unhide); This = good first screen then black; IAD Lab = hero then flat grey; Stripe Press = white band on top then content; Martin Laxenaire = still "LOADING"; Pollen = blank. Owner's call whether to unhide Only (and which others).

### Union and Grids notes (2026-11-29)
- Union: recaptured (prefix gu, tmp/rescroll/gu): only the hero shows (scroll-driven, flat below), so the image was not adopted. Found it is a documentary film site, not an awards site; rewrote the note from the hero and applied it (designs-sql.ts, tmp/designs/gu), cache cleared.
- Grids (grids03.obys.agency): still status 429 on retry (rate limit or block; not worked around). Note stays short. Retry later, or leave.

### Notes for the inner-only recaptured sites (2026-11-29)
- The "25" inner pages are 19 sites. 3 Sonnet subagents compared each live note with the retaken inner pages (inputs and outputs in tmp/designs/inner). Applied 14 rewritten notes (Layout and Facts lines mostly): Designed by Women, EssenInternational, Hello Monday, Only, basement.studio, Metalab, ToyFight, Anuc Home, Pollen, Foudre, Studio Rotate, Studio Ultra, Oui Will, UZIK. 3 were already right (Pryzm, Magnetism, emmitfenn.com). Lacoste Members Experience and United Carriers not applied: the subagent could not tell which image was which page, so their notes stay as before.
- Rewrites run 340-400 words, above the 330 target (hand-written SQL in tmp/designs/inner/apply.sql, not designs-sql.ts, which would blank home patterns when none are given). Cache cleared.
- Clipboard test: in the app's browser pane the Clipboard API write is refused (NotAllowedError); the execCommand fallback ran and the "Prompt copied" toast showed. The API success path still needs a click in a normal browser tab.

### Flat scroll-jacked sites: slow scroll tried (2026-11-29)
- recapture-scroll.ts gained --step, --dwell and --max-screens. Tried Noomo Agency and Stone and Style with --wait 5000 --step 0.35 --dwell 2500 --max-screens 14 (prefix f1, tmp/rescroll/flat). Both are WebGL: the later sections stay flat (Noomo) or black (Stone and Style), and the retakes lost hero content the current images have. Nothing adopted; the current t1 images stay (they already show the hero plus a little more). Conclusion: these sites cannot be captured below the hero with screenshots; accept hero-only.

### Unhid Only (2026-11-29)
- Only is listed again (listed now 321). Uploaded its retake (img/details/h6/<id>/full.webp, cdn-sync --add tmp/rescroll/only), set details.full/fullHeight 800 and showcase_pages position 0, patched its note (home is a subway-poster photo, not black), cache cleared; /references.json shows 321 items with the new image. The other five (This, IAD Lab, Stripe Press, Martin Laxenaire, Pollen) stay hidden. /site/{id}.md may serve the old note for up to an hour.
- Left open: Grids (429), and the real Clipboard API path needs one click in a normal browser tab.

### Resume here (2026-11-29, everything saved)
- State: 321 listed sites with notes. Agent discoverability shipped (homepage "For AI agents" block, head links, /llms.txt Quick start, docs/use-openrefs-in-a-project.md). Retried the 6 hidden homes: Only unhidden with a new image and corrected note; This, IAD Lab, Stripe Press, Martin Laxenaire, Pollen stay hidden. Union note rewritten (film site). 14 inner-only notes rewritten. Noomo and Stone and Style: slow scroll did not help (WebGL), current images kept (hero-only). recapture-scroll.ts now has --wait, --step, --dwell, --max-screens. All committed and pushed, nothing in flight.
- Open: Grids still 429 (short note; retry on another day, no workarounds); real Clipboard API path of Copy as prompt needs one click in a normal browser tab (the app pane refuses it; fallback works); Lacoste Members Experience and United Carriers notes not rechecked against their new inner pages (image-to-page mapping unclear); rewritten notes run 340-400 words (target 330); /site/{id}.md is edge-cached up to an hour (clear-cache.ts does not clear it).
- Lessons: node cannot spawn node_modules/.bin/supabase on Windows (run `pnpm supabase db query --linked -f file.sql` from bash with SUPABASE_ACCESS_TOKEN exported); designs-sql.ts blanks home patterns when home_patterns is missing, so write SQL by hand for note-only updates; new image paths are needed for any changed capture.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-29, Lacoste and United Carriers rechecked)
- State: the image-to-page mapping came from showcase_pages (Lacoste s1 page-2 = /fr/fr/ home; United Carriers s1 page-1 = insights article, page-2 = /about). 2 Sonnet subagents compared the notes: both needed changes and both are applied (hand-written SQL in tmp/recheck-2.sql). Lacoste: hero colour varies by locale (pink EN, green FR/DE), added the CRÉER / GALERIE links and the polo shadow. United Carriers: About is only dark in its hero (the "Our story" section is white), added the article page and header links, plus office and country facts. Both notes run about 355 and 390 words (target 330), kept to avoid dropping true detail. /site/{id}.md may stay cached up to an hour.
- Open: Grids still 429 (retry another day, no workarounds); real Clipboard API path of Copy as prompt needs one click in a normal browser tab; rewritten notes run 340-400 words (target 330); /site/{id}.md edge cache is not cleared by clear-cache.ts.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-29, Clipboard API verified)
- State: real Clipboard API path of Copy as prompt tested on the live site (Lacoste page) in Chrome via Claude in Chrome. After the user allowed Chrome's clipboard-read prompt, the button read "Copied" and readText returned the 3,564-character prompt: the wrapper text, the current design note (CRLF line endings) and the page link. It is not byte-identical to /site/{id}.md by design (that file has front matter). No code changes.
- Open: Grids still 429 (retry another day, no workarounds); rewritten notes run 340-400 words (target 330); /site/{id}.md edge cache is not cleared by clear-cache.ts.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-29, Grids retried, still blocked)
- State: single plain probe of grids03.obys.agency returned 200, but the Playwright capture (recapture-scroll.ts, prefix gr, wait 4000, one worker) got status 429, so nothing was captured and nothing changed. Looks like bot or rate-limit protection that treats the browser differently; not worked around. The Grids note stays short.
- Open: Grids (429 for the browser capture; try again on another day, or leave it); rewritten notes run 340-400 words (target 330); /site/{id}.md edge cache is not cleared by clear-cache.ts.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-29, agent-browser trial done)
- State: agent-browser 0.45.0 installed globally (npm -g; npm skipped its postinstall because it is not on allow-scripts, the CLI works) with Chrome for Testing 158 in ~/.agent-browser. Trial on 3 home-only sites with 3 Sonnet subagents, headless, no logins, no attach to the user's Chrome (images in tmp/agent-browser-trial/): operate.so (3 inner pages: sign-up form, privacy, terms; `snapshot -i -u` listed every link with its href, about 100 s), folkstrategies.com/en (one-page site, nothing to find; FR toggle clicked fine), mikematas.com (single-page app with no links: refs were unreliable, covered-element errors, stale refs after reload, overlay state stuck, about 3 min, only 2 overlays captured by clicking coordinates).
- Verdict: good at link inventory on normal multi-page sites; no better than scripts/capture-inner-loose.ts, which already uses the sitemap, looser link rules and clicks on non-link nav items, and weak on JS-only sites. Not adopted for bulk capture; useful for ad-hoc agent browsing and as a pairing of `snapshot -i -u` with sitemap.xml. Possible low-value idea: a /llms.txt line pointing agents at agent-browser (not done, owner's call). Agent-Reach not adopted (login-gated and social platforms, cookie copying, remote install).
- Open: Grids (browser capture gets 429, curl gets 200; try another day or leave); rewritten notes run 340-400 words (target 330); /site/{id}.md edge cache is not cleared by clear-cache.ts; more inner pages for home-only sites (owner asked, not planned).
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Cache fix for /site/{id}.md (2026-11-29)
- The .md route now sends s-maxage=600, stale-while-revalidate=600 (was 3600 / 86400), so edited notes show within about 10 minutes. clear-cache.ts clears only the in-app tag cache and now prints that the CDN copy is not cleared. Needs a deploy. Typecheck passes; lint has 5 pre-existing require() errors unrelated to this change.

### Trimmed the 24 longest notes (2026-11-29)
- 24 notes over 380 words trimmed by 3 Sonnet subagents (8 each; inputs and outputs in tmp/trim, SQL in tmp/trim/apply.sql made by tmp/trim/make-sql.mjs) and applied by hand-written SQL. Longest was 498, now 381. Checked in code against the originals: every hex value, URL, heading and Facts section is unchanged; two flagged quotes were false alarms. 21 notes landed at 331-350 words, 3 stayed at 366-380 (United Carriers, Content Architecture, July Fund) because going lower dropped observed details. Lacoste and United Carriers were trimmed from the versions rewritten earlier today. In-app cache cleared; /site/{id}.md can lag up to 10 minutes.
- Still over 330: 128 notes (most between 331 and 380); the other 104 are not trimmed. Owner's call whether it is worth doing.

### Why 69 sites have no inner pages (2026-11-29, planning only, nothing captured)
- Joined the 69 home-only listed sites with every results.ndjson under tmp (290 files; tmp/ho-causes.mjs, output tmp/ho-causes.json). 67: earlier runs ran and found no inner pages; 2: blocked or error status (Grids 429, collagecrafting.com/en); 0: never tried. So the earlier top-ups were not skipped; what is left is mostly single-page, WebGL or scroll-jacked sites (bruno-simon.com, activetheory.net, folkstrategies.com/en, mikematas.com and similar).
- One gap: operate.so was in the 67, yet the agent-browser trial found /sign-up (a multi-step form), /privacy and /terms there. capture-inner-loose.ts keeps contact and legal pages only as a last resort, and sign-up/form pages may be skipped. Idea (not done): a link-inventory pass over the 67 with `agent-browser snapshot -i -u` plus sitemap.xml, flagging only sites that link to forms, pricing or sign-up pages, then capture just those. Owner's call.

### Link inventory over the home-only sites (2026-11-29)
- scripts/inventory-links.mjs (agent-browser headless, own sessions, reads links and /sitemap.xml only; no clicks or forms; reruns skip done sites; calls the native binary directly because Windows shells could not find the global command). Ran on 67 of the 69 home-only sites (Grids and collagecrafting.com/en skipped as blocked): 61 read, 6 failed. Results in tmp/inventory/results.ndjson, table from tmp/inv-table.mjs.
- Findings: only 2 real candidates: operate.so /sign-up (multi-step form) and telescope.fyi /login (sign-in page, lower value). illoca.unseen.co only has in-page sections. 11 other flagged sites link only to legal pages, PDFs, their own home or /404. 47 sites have 0-1 internal links (single-page, WebGL or scroll-jacked). Nothing captured.
- Dead domains (ERR_NAME_NOT_RESOLVED): admirhadzic.com, flecto.io, www.flshfrm.com, www.miragefestival.com: candidates to unlist, owner's call and not checked beyond DNS. lynnschmidt.de refused client-side (ERR_BLOCKED_BY_CLIENT); thibaudallie.com timed out (could be retried).
- Open: capture operate.so /sign-up and maybe telescope.fyi /login; decide about the 4 dead domains; Grids (browser gets 429); 104 other notes over 330 words.

### Captured 2 inner pages (2026-11-29)
- operate.so/sign-up (seven-row sign-up form on green) and telescope.fyi/login (split login: panel plus photo) captured with recapture-scroll.ts (prefix ip1, tmp/rescroll/ip1), no bot check or error, nothing filled in or submitted. Uploaded with cdn-sync.ts --add (details project now 7,472 files; the script dropped 1 file the site no longer used; both images return 200 image/webp). Recorded with inner-loose-sql.ts as untagged showcase_pages rows at position 1, so they appear for page-type tagging. Titles read from the pages: "Sign up — Operate" and "Telescope".
- Both notes: Facts now say 1 inner page, and one Layout sentence describes the page (checked against the screenshots; no new hex values). Notes are now 383 and 374 words, a little over the 330 target. Cache cleared; /site/{id}.md can lag up to 10 minutes.
- Open: tag the 2 new pages with a page type; the 4 dead domains (admirhadzic.com, flecto.io, www.flshfrm.com, www.miragefestival.com) are candidates to unlist; Grids (browser gets 429); 104 other notes over 330 words (most 331-380); the .md route change needs a deploy.

### Correction: dead domains already unlisted (2026-11-29)
- The 4 dead domains from the link inventory (admirhadzic.com, flecto.io, www.flshfrm.com, www.miragefestival.com) are already status hidden; nothing to unlist, nothing changed. The earlier "69 home-only sites" and the inventory covered every item that has a note, hidden ones included (321 listed + 9 hidden), so a few of the 67 were never visible. DNS: flecto.io, flshfrm.com and miragefestival.com do not exist; admirhadzic.com answers SERVFAIL on three resolvers (unreachable either way).
- lynnschmidt.de (refused by agent-browser, ERR_BLOCKED_BY_CLIENT) and thibaudallie.com (timed out in the inventory) are alive: plain requests return 200. Both stay listed. lynnschmidt.de has no inventory result; a retry could be done if wanted.
- Open: tag the 2 new inner pages with a page type; Grids (browser gets 429); 104 other notes over 330 words; the .md route change needs a deploy.

### Tagged the 2 new inner pages (2026-11-29)
- operate.so /sign-up: page_type other, patterns minimal. telescope.fyi /login: page_type other, patterns split-screen, minimal. The page-type list has no form or login type; schema left as it is (a migration adding signup/login types is the alternative, owner's call). Hand-written SQL, verified.

### Trimmed the 36 notes still over 350 words (2026-11-29)
- 36 listed notes (351-384 words) trimmed by 3 Sonnet subagents (inputs and outputs in tmp/trim2, checked in code by tmp/trim2/verify.mjs, SQL tmp/trim2/apply.sql) and applied by hand-written SQL. Checks against the originals: every hex value, URL, heading, Facts section, quoted text and measurement preserved; the operate.so sign-up and telescope.fyi login sentences kept. 35 notes now at 350 words or fewer (a plain whitespace split; the DB word count adds one for the trailing newline, so it shows 7 as over 350). United Carriers stays at 377: the rest is concrete detail. I restored "face" in its "bold display face" (a trimmer clipped it). A few whole sentences were dropped where the Palette, Layout or Facts section already said them (for example basement.studio's "Page types captured" line, Telescope's "The headline is quiet, not bold.").
- Now listed notes: 321, of which 120 sit at 331-350 (treated as meeting the ~330 target), 1 above 350 (United Carriers). Cache cleared; /site/{id}.md can lag up to 10 minutes.
- Deploy check: the .md cache commit (271027f) and the latest commit both show a successful Vercel deployment (GitHub commit status). The live headers hide s-maxage, so the new value itself was not read.
- Open: Grids (browser capture gets 429; plain requests 200; not retried, no workarounds); optionally a migration adding signup/login page types (currently tagged other).

### Resume here (2026-11-30, everything saved)
- State: 321 listed sites with notes. Today's work, all committed and pushed: Lacoste Members Experience and United Carriers notes rechecked and rewritten; Clipboard API path of Copy as prompt verified live in Chrome; agent-browser 0.45.0 trialled (3 sites) and installed globally, memory saved (built-in browser by default, agent-browser only for bulk or parallel browsing; Agent-Reach rejected); .md CDN cache cut to 10 minutes (deployed, GitHub status success); 60 notes trimmed (24 + 36), 35 of the 36 final-pass notes at 350 words or fewer, only United Carriers at 377; link inventory over 67 home-only sites (scripts/inventory-links.mjs) found only operate.so /sign-up and telescope.fyi /login, both captured, uploaded, recorded, described in their notes and tagged other; the 4 dead domains were already hidden. Nothing in flight.
- Open: Grids (browser capture gets 429 while plain requests return 200; retry on another day, no workarounds); optional migration adding signup and login page types (those 2 pages are tagged other); 5 lint errors from require() imports (pre-existing, not from today's changes); the live .md s-maxage value itself was not read (headers hide it); inner pages: 47 home-only sites have 0-1 internal links (single-page/WebGL), nothing more to capture without new ideas.
- Lessons: node scripts cannot find global npm commands through a Windows shell (call the .exe directly); DB word counts via regexp_split_to_array(trim(...)) add 1 for a trailing newline; write SQL generators as script files, because long one-line commands can trip the safety check; hidden items are included in any query that does not filter status = 'listed'.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-30, unhide plan agreed; nothing changed in the database yet)
- Owner wants more of the hidden list shown, automated. Agreed direction: two tiers (full notes for the best sites, lighter entries of screenshot, tags and a one-line note for the rest) and later a nightly promotion job with a daily cap and a spend cap (monthly limit still to be set by the owner).
- Read-only counts (showcase_features joined to showcase_items, hidden): 27 galleries hold 1,038 listed and 26,040 hidden credits. The FWA and Lapa Ninja have no rows. Grids is a site, not a gallery.
- Agreed step: unhide the sites from these 20 galleries that pass the checks: Godly, Three.js, Apple Design Awards, LaudableApps, Framer Gallery, Land-book, Dark Mode Design, SiteInspire, Design Nominees, CSS Winner, Siiimple, Admire The Web, Style UI, Webdesign Inspiration, Ecomm.design, Best Website Gallery, Curated, CSS Nectar, SaaS Landing Page, Banani. They hold 2,534 unique hidden sites; 1,886 have a picture, 1,884 a real screenshot, 1,831 a real screenshot with no ai_flag (54 flagged low_quality or broken). Not yet checked: dead links beyond those flags.
- Plan awaiting the owner's approval (do not build before asking): leave Style UI, Three.js and Apple Design Awards hidden for now (tools, demos, apps need their own category); unhide the rest in one tagged batch so it can be reversed with one query; lighter tier only; clear the cache; spot-check about 20 live; save progress, commit and push. Owner's question still open: also include those three groups, or not.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-30, menu split and unhide batch A: live and checked)
- Owner approved: two menus on the home page, "Website references" and "UI libraries & tools" (`?kind=tools`). Migration 20261130000100 (applied) adds `showcase_items.kind` (generated: tools when categories include ui-kit or design-tools, else website) and `unhide_batch`; `search_showcase` and the three counts functions take `p_kind` (default website, search also takes `any`). `/showcase.json?kind=`, `/references.json?kind=` (default website; `kind` field added), `llms.txt`, `page.tsx` and `directory.tsx` updated. Tools menu always shows Everything (no staff picks); category and style filters reset when switching menus. typecheck and build pass; lint only has the 5 old require() errors in tmp/. Checked in the local build: 2,726 websites, 46 tools, no library in website results.
- Batch 2026-11-30-a (scripts/sql/2026-11-30-unhide-batch-a.sql): unhid 2,451 sites (2,405 websites, 46 tools) from 18 smaller galleries plus Style UI that passed the checks (not editor-hidden, no AI flag, live address, real screenshot). Lighter tier only: no design notes, many without style tags. GradientDeck UI included as websites. Reverse: `update showcase_items set status='hidden' where unhide_batch='2026-11-30-a'`.
- Not done on purpose: Three.js (384) and Apple Design Awards (179) stay hidden. The 20 listed Three.js sites were NOT hidden: all 20 are staff picks and also featured by other galleries (none are Three.js-only), so they are real website picks. Owner agreed: keep them listed.
- Live check passed after the deploy (cache cleared): /showcase.json 2,726 websites, 46 tools, no library in website results; home page shows both menus.
- Open: nightly promotion job (spend cap not set); Grids retry; signup/login page types; 5 lint errors in tmp/.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-30, everything finished and saved)
- Lint: `tmp/**` ignored in eslint.config.mjs, so the 5 old require() errors are gone (0 errors, 3 warnings).
- Page types `signup` and `login` added (migration 20261130000200 applied, page-types.ts, llms.txt). Retagged operate.so /sign-up (signup), telescope.fyi /login and the Shopify customer login (login).
- Grids retried once on a new day (scripts/capture-details.ts, prefix v8): still status 429, so no capture and no workaround. Short note stays; try again another day.
- Nightly promotion built: scripts/promote-nightly.mjs, run last by scripts/daily-captures.sh. Settings in scripts/promote.config.json (enabled true, 25 a night, 2,000 total; set enabled false to pause). Picks hidden websites best-first (staff picks, most galleries, tight galleries), same checks as batch A plus a live address check, tags each night unhide_batch = <date>-nightly, clears the cache, logs to tmp/promote.log. First run today promoted 25. It costs no tokens and writes no notes; the new sites are the lighter tier. The CI workflow (.github/workflows/daily-captures.yml) does not run it yet; only the PC job does.
- Owner has no token budget: no automated note-writing. Lighter-tier sites stay without design notes; full notes only by hand in a session.
- Open: Grids on another day; the live .md s-maxage value not read.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-30, nightly job also in CI)
- The nightly promotion now also runs in .github/workflows/daily-captures.yml (07:00 UTC, step "Promote more sites"); it skips when the PC job already promoted that day. scripts/promote-nightly.mjs picks the supabase CLI per platform. GitHub has no REVALIDATE_SECRET secret, so a CI run cannot clear the cache (it expires in 10 minutes anyway); add the secret to clear it at once.
- Style tags: only 28 of 2,751 listed websites have none (checked), so no tagging pass is needed; the earlier note that many lighter-tier sites lack tags was wrong.
- Tomorrow: read tmp/promote.log, confirm 25 more were promoted, spot-check about 20 new sites. Grids: another day.

### Resume here (2026-11-30, nightly promotion checked)
- tmp/promote.log has one real run (12:53 UTC, 25 promoted, 0 failed the live check) and one "already ran today". The CI step was only added today and the last "Daily captures" run (2026-11-29, success) predates it, so 25 more and a CI-run promotion are not yet confirmable. Check again after the next 07:00 UTC run.
- Live spot-check of all 25 of 2026-11-30-nightly (HTTP 200 each): 20 look right. Weak: Karst Stone Paper redirects to a myshopify.dev preview (Karst Goods); Pollen (pollenlondon.com) now lands on pollen.design, a different company; Dow-Smith Studio now lands on jakedowsmith.com (different host and title); SPACE10 title says "2015-2023" (archived); Nuno Coelho Santos moved to nunocoelho.me (same person, fine). 2 of 25 have no categories.
- Proposed tighter checks (not built, awaiting owner): reject when the final address leaves the stored domain; reject dev/preview hosts (myshopify.dev, vercel.app, netlify.app, pages.dev); reject titles with parked/for sale/coming soon/404/archive years; require at least one category; log the final host per site.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-30, tighter promotion checks built)
- scripts/promote-nightly.mjs now rejects a candidate when: it has no category; the final address leaves the stored domain (root-domain compare, so a moved site is skipped); the final host is a dev/preview host (myshopify, vercel.app, netlify.app, pages.dev, etc.); or the title looks parked, for sale, coming soon, 404 or an archive year range. Each skip is logged as "skipped <name>: <reason>" in tmp/promote.log. Candidate pool widened to 6x the daily need. Dry run on today's 25: flags Karst Stone Paper (dev host), Pollen, Dow-Smith Studio and Nuno Coelho Santos (left domain), SPACE10 (archive title).
- NOT done: re-hiding Karst Stone Paper, Pollen, Dow-Smith Studio and SPACE10 (the tool was denied; owner has not said to). Nuno Coelho Santos is the same person on a new domain, so keep listed. Daniel Eckler and Josef Lueger have no categories but are fine. Re-hide with: update public.showcase_items set status='hidden' where unhide_batch='2026-11-30-nightly' and name in (...); then node --env-file=.env.local scripts/clear-cache.ts.
- Lint 0 errors, typecheck passes. Still unconfirmed: the next 07:00 UTC CI run.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.
- Done (owner said "i trust your judgment"): re-hid Karst Stone Paper, Pollen, Dow-Smith Studio and SPACE10 from batch 2026-11-30-nightly; cache cleared (.md pages can lag 10 minutes). Batch now has 21 listed. Tomorrow's run adds 25 under the new checks.

### Resume here (2026-11-30, home redesign mockup written; nothing built in the app)
- Installed two skills locally in .claude/skills (untracked on purpose, project only): web-design-guidelines (vercel-labs, review rules) and ui-ux-pro-max (nextlevelbuilder, local search). Do not commit .claude/.
- Mockup: docs/mockups/home-redesign.html (open in a browser). Changes proposed: sticky header with search, Page types and For AI agents moved into it (agents text in a dialog); intro cut to a headline and one line (hero decor and stats pill removed); one sticky toolbar with Top picks/Everything, a scrolling category row and a Filters button; Style, Layout and Colour moved into a Filters popover (bottom sheet on phones) with removable active chips; grid starts above the fold.
- Not done: audit of the mockup against the guidelines file, owner review, building it in src/app/page.tsx, directory.tsx and site-header.tsx. Mobile check of the final mockup was interrupted (tab reload); desktop check passed.
- Nightly promotion: still unconfirmed (see the 2026-11-30 entry above); check after today's CI run.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-30, home redesign built locally; lint 0 errors, typecheck and build pass)
- Built from docs/mockups/home-redesign.html: slim intro (hero decor deleted), header links Page types and For AI agents (src/components/agents-dialog.tsx; the same two links sit under the intro below 768px), toolbar with Top picks/Everything, a scrolling category row (counts now in tooltips) and a Filters button; Style, Layout and Colour moved into a right-hand Filters panel (Sheet, full width on phones) with removable active chips; "Switch to UI libraries & tools" is a link in the count line.
- Differences from the mockup: search stays in the page (above the toolbar) rather than in the header, so live search keeps working; Filters is a side panel, not a popover; the toolbar is sticky from 768px up only (on phones it would take 124px).
- Checked in the browser: desktop and 375px render, no console errors, a style filter updates the URL and count (162 of 403), agents dialog opens, no horizontal scroll. Guidelines audit done by hand against the rules file (placeholders end with an ellipsis, overscroll-contain, remove-filter label).
- Not done: deploy and live check; the 21-pill category row scrolls sideways (mouse users need shift-scroll or a trackpad; consider arrows if it feels hard); nightly promotion still unconfirmed (see 2026-11-30 entries above).
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.
- Deployed (2026-11-30): commit 128f277 deployed on Vercel (GitHub status success); https://ref-index.vercel.app/ shows the new home page (slim intro, toolbar, Filters button, 403 top picks), no console errors. Live phone width and the Filters panel were checked locally only.

### Resume here (2026-11-30, glow removed and speed pass)
- Removed the glowing border (Beam) on staff-pick thumbnails in src/app/directory.tsx. On the live home page it ran 60 infinite animations at idle; locally it dropped to the search field's beam only (shown while the field is focused). The search glow stays.
- Speed: chip and switch changes now load at once (the 250 ms wait stays for typing only); the sticky toolbar no longer uses backdrop blur over the image grid. Checked and left alone: thumbnails are 6-21 KB WebP with immutable cache, /showcase.json is cached at the edge for 10 minutes (first hit about 0.7 s), home HTML is 212 KB with about 0.5 s to first byte.
- Not measured: real scroll frame rate (the browser pane was hidden, so frame timing was unavailable). If it still feels slow, next candidates: fewer cards in the first HTML (60 to 24), and reading the Vercel speed data.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-30, Sites | Pages | UI libraries switch)
- New src/components/browse-switch.tsx: one switch, first on the home page and on /pages. Sites and UI libraries switch in place on the home page; Pages links to /pages (and from /pages the other two are links). The header's Page types link, the "Switch to UI libraries" link and the "← All sites" link are gone; the header keeps only "For AI agents" (also under the intro on phones). Checked locally on desktop: switching to UI libraries gives ?kind=tools and 46 tools; /pages shows Pages selected.
- Not checked: phone width of the new switch, live deploy. Pages is still its own page (not in-place); the in-place version is a later option.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.
- Live check passed (2026-11-30, commit 5e89627 deployed): at 375px the Sites | Pages | UI libraries switch fits (252px wide, 44px targets, no horizontal scroll, 0 idle animations), and the Filters panel fills the screen with "Clear all" and "Show 403 sites" in view. Desktop live check of the switch itself was done locally only.

### Resume here (2026-11-30, pattern row on /pages restyled as a sub-filter)
- src/app/pages/page.tsx: the pattern chips now sit under a left rule with a "Pattern" label, smaller and softer than the page-type chips (muted fill; selected = accent fill with a ring), and read "Hero video", "3D WebGL" instead of the raw tags (URLs unchanged). Checked locally on desktop; not checked on phone or live.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.

### Resume here (2026-11-30, phone filters are dropdowns)
- New src/components/filter-dropdown.tsx. Under 640px the home page shows `Category: All ▾` (single choice) plus `Style`, `Layout`, `Colour` as multi-select checkbox lists (stay open while ticking; sticky Done button; up to 4 styles in all, as before), and /pages shows `Page type` and `Pattern` as single-choice link lists (counts as hints). From 640px up nothing changed: chips, Filters side panel, pattern sub-row. 44px rows throughout.
- Checked locally at 375px: Style list opened, two ticks gave ?style=minimal,bold and 2 checked with the list still open; Page type list on /pages navigated to ?type=pricing keeping the pattern. At 1280px the chips and Filters button show and no dropdowns. Lint 0 errors, typecheck and build pass.
- Not checked: live deploy; the Done button was added after the phone test (typecheck only); Layout and Colour lists and the Category list on the home page weren't opened.
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.
- Live check passed (2026-11-30, commit 95a3ac9 deployed): at 375px on ref-index.vercel.app, the Layout list ticks Grid and Bento and stays open, Done closes it; Colour ticks Dark; Category picks Portfolio and closes; /pages Pattern picks Big type and keeps Page type (48 cards); no horizontal scroll.
- OPEN, found in that check: within one group a multi-select reads as "any of these", but the filter is "must have all". Grid + Bento returned 0 of 403 sites (a site rarely has two layouts). Proposed fix: OR within a group (Layout, Colour, Style each), AND across groups. Needs a change in the search query (src/lib/db/showcase.ts) and the wording "A site must have all of them"; not started, awaiting owner.

### Resume here (2026-11-30, Pages is an in-place tab)
- Pages now switches in place like Sites and UI libraries: src/app/pages-panel.tsx holds the Pages list (page-type and pattern chips on desktop, dropdowns under 640px, 100 per load from /pages.json, "Show more", a skeleton while the first batch loads). The intro and switch stay; the search box is hidden in Pages. Address: /?show=pages&type=..&pattern=.. (new param `show`, because `view` already means Top picks/Everything). /pages now redirects there, so old links and the "Human version" line in llms.txt still work; /pages.json is unchanged. The server includes the first 48 pages in the HTML when the address asks for Pages.
- Checked locally: Pages tab loads in place (same document, h1 stays, 1,056 pages, 100 cards), type and pattern filters update the address and list (Pricing + Big type = 2), Sites tab returns with search and 403, /pages?type=pricing&pattern=big-type redirects and renders, and the phone dropdown changes the type in place. Lint 0 errors, typecheck and build pass.
- Not checked: desktop-width layout of the Pages tab after the move (the pane was phone-width), live deploy, the Show more button, the any-vs-all filter question (still open, see above).
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task.
- Live check passed (2026-11-30, commit 67fb9a7 deployed): on ref-index.vercel.app at 375px, Pages switches in place (same document, headline stays, 100 cards, no horizontal scroll), the Pattern dropdown picks Marquee (37 pages, address ?show=pages&pattern=marquee), and switching to UI libraries gives ?kind=tools with 46 tools. /pages?type=pricing redirects (307) to /?show=pages&type=pricing; /pages.json still 200.

### Resume here (2026-11-30, end of session, everything saved and pushed)
- Shipped and live today: home redesign (slim intro, toolbar, Filters side panel, removable chips), thumbnail glow removed and filter changes load at once (speed), Sites | Pages | UI libraries switch with Pages as an in-place tab (/pages redirects to /?show=pages), pattern sub-filter styling, phone filters as dropdowns (home and Pages). Last commit pushed: 048259c.
- Local only, on purpose: .claude/skills (web-design-guidelines and ui-ux-pro-max, project use only, do not commit) and .claude/launch.json.
- Open, in this order for tomorrow:
  1. Nightly promotion under the new checks (not confirmed yet): read tmp/promote.log (look for "skipped <name>: <reason>" lines), confirm the GitHub "Daily captures" run succeeded including the "Promote more sites" step, spot-check about 20 of the new sites live, tell the owner if picks still look weak. Needs the 2026-12-01 run (07:00 UTC schedule, runs have started around 16:00-17:00 UTC).
  2. Owner decision pending: within one filter group (Style, Layout, Colour) should a multi-select match ANY of its choices (OR within a group, AND across groups)? Today it is AND, so Grid + Bento returns 0 of 403. If yes: change the query in src/lib/db/showcase.ts (p_styles filter) and the helper text "Pick up to four. A site must have all of them." in the Filters panel and phone dropdowns; keep the 4-selection limit.
  3. Smaller, none started: category row on desktop scrolls sideways (consider arrows); real scroll smoothness not measured (pane was hidden); if still slow, load 24 cards first instead of 60 (owner said 60 is fine, so leave it); desktop-width live check of the Pages tab was done locally only; Grids still blocked (429).
- Rules: Sonnet only, no Haiku, at most 3 subagents at once, don't poll, save progress and commit/push after each task. Plan anything beyond a check and ask before building.
