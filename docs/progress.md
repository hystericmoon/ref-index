# Progress

Read this at the start of every session. Rewrite "Resume here" after each task (replace it, don't append),
and keep the whole file under about 100 lines. Older history is in git: `git show 37a5b74:docs/progress.md`.

## Resume here (2026-12-31; Resources is on branch `resources`, NOT pushed or live)
- RESOURCES, WAITING FOR THE OWNER'S YES: `/resources` plus five pages (inspiration galleries, UI kits, icons and fonts, illustrations and gradients,
  design tools), 143 hand-described sites: 76 from the owner's bookmarks and the 67 listed tools. Entries: `src/lib/resource-list.ts` (categories in `resources.ts`);
  pictures: `public/resources` (640x400 WebP). No database change. The "UI libraries" tab is now "Resources"; the searchable list stays at `/?kind=tools`.
  A tool added to the database does not show on /resources until it gets a line in `resource-list.ts`. "Free" means fully free, confirmed on the site.
  Left out: Glaze and Fonts in the Wild (now gambling sites), Ingradients, OpenUI, MC2 UI, UserStock (down on 2026-12-31).
  Checks (PC only): `tmp/resources/check.mjs` against a server on port 3001. To release: merge into main and push.
- Edge caching added on `/` via `Vercel-CDN-Cache-Control` (`s-maxage=600, stale-while-revalidate=3600`) in `vercel.json` to prevent cold-start TTFB spikes.
- MAIN ADDRESS is now https://openrefs.hahostudio.id (`SITE_URL` in `src/lib/brand.ts`); openrefs.vercel.app redirects to it (308, `vercel.json`),
  except `/google62d1ad27ce112163.html`. Supabase Auth's Site URL is the new address, which is what lets sign-in return there: don't change it back.
  NEXT (owner): add the new address to Search Console and submit its `/sitemap.xml`.
  Home page has `WebSite` JSON-LD (publisher Haho Studio); security headers, with `payment=()`, are in `vercel.json`; the contact address is
  mail@hahostudio.id (`CONTACT_EMAIL`). Keep the `openrefs-thumbs*.pages.dev` picture hosts: Haho Ops allows them.
- NEW DEFAULTS, LIVE since 2026-12-27 (owner approved, live site checked): dark theme and "Plain pictures"
  are on by default; the wall of shapes is now `?look=shapes` (old `?look=plain` links still work). In dark mode every logo is lime in all sections.
  Visitors who already pressed the theme button keep their choice. Quick checks (PC only): `tmp/re/defaults.mjs`, `tmp/re/live-defaults.mjs`.
- NEXT: nothing half-done. Ask the owner how the redesign feels on a real phone (long scrolling is the weak spot) and whether the signed-in
  library and curate pages look right, then fix what they report. After that, the "Later ideas" below (each needs a yes).
- REDESIGN: LIVE since 2026-12-26 (owner approved), merged from branch `redesign`.
  Everything is a solid logo shape with a slit (`src/app/shapes.css`; `--o` 0 shut to 1 open). `components/wall.tsx` (`useWall`) opens shapes near the pointer,
  or mid-screen on touch; elsewhere `.shape-solo` opens on hover in CSS. Colour per section via `data-ground` (Sites lime, Pages lilac, UI libraries tomato);
  `lib/flood.ts` floods the change from the pressed button. The site panel opens out of the pressed shape (`lib/tile-origin.ts`, `detail-sheet.tsx`).
  Small pieces: `components/motion.tsx`. Lettering: Gasoek One (`shout`) and Onest. "Plain pictures" is the plain grid. Reduced motion shows a still version.
  Checks (PC only): `tmp/re/shots.mjs`, `checks.mjs` (axe, typing, SEO), `speed.mjs`, `film.mjs`. A phone slowed 4x scrolls at about 40 fps, 21 with 384 shapes loaded. Not tried on a real phone; signed-in library and curate pages not checked.
  Undo: `git revert -m 1` the commit "Merge the redesign" (no data changed).
- "Similar sites" released: 6 cards at the bottom of /site/<id> (`similar-sites.tsx`), read from table `showcase_similar`
  (38,628 matches, 3,219 sites). Matches come from `scripts/similar-sites.ipynb` (source: `similar-sites.build.py`) on a Colab T4:
  about 7 minutes; the session used 0.66 units with idle time (199.34 left, about 1.32 an hour). A copy is in the owner's Drive.
  Rerun now and then: nightly sites have no matches until then. Steps: run the notebook, save `similar-sites.json` to `tmp/`,
  `node scripts/similar-sites-sql.ts tmp/similar-sites.json tmp/similar.sql`, load it with `supabase db query --linked -f`, clear the cache.
  The browser pane's download needs someone at the PC to accept the save dialog; if nobody is there, print the matches in a cell as
  base64 with a sha256 and read the page text (`tmp/similar-decode.mjs`, `tmp/similar-ids.mjs`). Page check: `tmp/similar-verify.mjs <url>`.
  807 of the sites are App Store pages (they match each other well).
- Popup check and retakes done (2026-12-26): `scripts/find-popups.ipynb` (source: `find-popups.build.py`, Qwen3-VL 4B, about 1 s a picture)
  checked 2,412 sites; 162 looked bad by eye; 126 retaken pictures are live under `img/v5/`, 36 kept their old one because the retake was
  no better or failed (e.g. Control, Flying Papers, NAMESAKE, Bink, Charlie, Noomo Beat, CLOU). Then matches were rerun and loaded.
  `capture-showcase.ts --ids <file> --popups --prefix <new>` takes off pop-ups of any wording (`hidePopups` in `consent.ts`): only for pages
  known to show one, and check every result by eye. Tiled 2x2 pictures are a capture glitch: retake with 2 workers.
  Undo (PC only): old pictures in `tmp/popups/before/<id>.webp`, old paths in `tmp/popups/undo.sql`. Put the files back in
  `cdn/openrefs-thumbs/<old path>` and upload them before running the SQL (cdn-sync deletes unused pictures).
- Search by look is LIVE (2026-12-26): 2,412 websites have a written description (background, accents, picture, layout, mood, lettering)
  in table `showcase_descriptions`, read by `search_showcase` (names, categories and tags still rank first). "red sweater", "purple background
  with a sphere" work. Made by `scripts/describe-sites.ipynb` (source: `describe-sites.build.py`, Qwen3-VL 8B, L4, 1 h 46 min, 5 units).
  Checked by eye: colours and picture right in 48 of 48 samples. Lettering is stored only where both answers agree and it isn't plain sans
  (540 sites, about 4 in 5 right). Not described: the 807 App Store pages, tools, and sites added after today.
  Rerun: run the notebook, save the PART output from the page, `node tmp/describe-decode.mjs <saved> tmp/descriptions.json` (PC only),
  `node scripts/site-descriptions-sql.ts tmp/descriptions.json tmp/descriptions`, load each file with `supabase db query --linked -f`
  (one command at a time), clear the cache. Undo: a new migration that restores `search_showcase` from `20261203000100` and drops the table.
- Colab balance: 192.45 units, disconnected. An L4 costs 2.73 units an hour, a T4 about 1.32, an A100 9.59.
- Dead listings hidden for good (2026-12-26, owner approved): Rally, Clockwise, Reworkd, Bento, Fontsmith Variable Fonts, Collage.
  Undo: `tmp/dec26-undo.sql` (PC only), then clear the cache. /zeroz is back and Tilton was retaken: both kept.
- Findable on Google (2026-12-26, live): before this, Google had 0 pages of the site. Now: `sitemap.ts` (2,533 addresses: site pages with a
  description or inner pages, collections, main views), `robots.ts`, one title and canonical per kind of home view, richer /site titles, and
  "How it looks" on /site pages without a design note (`site-look.tsx`). 43 collections at /collections/<slug> (`src/lib/collections.ts`,
  intros by hand; colour ones use the described background, the rest the tags; App Store pages left out), linked from the footer and
  from category pills. `@modal/[...rest]` closes the site panel when a link inside it leads elsewhere. Check: `tmp/seo-check.mjs <url>` (PC only).
  Search Console (owner's Google account): https://openrefs.vercel.app/ verified by `public/google62d1ad27ce112163.html` (never delete it);
  sitemap submitted 2026-12-26, read fine, 2,533 pages found. Look at Indexing > Pages around 2027-01-09.
- Logo (2026-12-26): "Footnote lettering", outlines in `src/lib/logo.ts`, shown by `src/components/logo.tsx`; icons in `src/app` (favicon.ico, icon.svg, apple-icon.png).
  Accent is the logo's lime (#d8f04a) in `globals.css`: only a fill under dark text. Lines and links use `ring`/`link`, which stay dark on the light theme.
- Later ideas (ask first): a monthly notebook that describes and
  matches new sites together; tag suggestions from the descriptions; similar pages; the App Store pages.
- Nightly promotion now rejects spam (gambling etc.) and parked pages: `scripts/live-check.mjs`, used by `promote-nightly.mjs`.
  Tested 2026-12-17 on 2,309 saved addresses (only real problems flagged) and on the next 150 candidates (25 still pass).
  First real run is the next nightly: look for "spam" / "parked" in `tmp/promote.log`.
- Site and category review done (2026-12-17, owner approved): 26 dead, spam or duplicate listings hidden, 55 categories fixed. Undo (PC only):
  `tmp/dec17-undo.sql`, `dec17b-undo.sql`, `dec17c-undo.sql`, then clear the cache. Checker: `tmp/site-health.mjs`.
  To hide a site for good ALSO set `reviewed_at = now()`: nightly promotion relists hidden sites without it.
  Block automated visits, not confirmed: Laravel, Amrit Palace, Warren & Mahoney, Verba, Akson. 34 sites have no category.
- Now 3,041 websites and 67 tools listed. Daily jobs healthy. Nightly promotion still adds 25, but skips are rising
  (23 on Dec 4, 97 on Dec 17; mostly no category or redirects to another domain), so the hidden pool is thinning.
- Static home: SHELVED by the owner (2026-12-11), kept as local branch `static-home`: slower on phones, and filtered links flashed.

## What is live
- https://openrefs.hahostudio.id (old ref-index.vercel.app redirects with a 308) (Next.js on Vercel, Supabase Tokyo project `kolzsxfgqodulzteocnd`). 3,041 listed websites
  plus 67 UI libraries and tools (2026-12-17; grows nightly); 425 "top picks" (staff picks). About 321 curated sites have design notes and inner pages;
  the rest are a lighter tier (screenshot, tags, no note).
- Home (`src/app/page.tsx`, `directory.tsx`, `pages-panel.tsx`, `view-toggle.tsx`): arrival logo, switch, search, wall or plain pictures, Top picks/Everything, category row,
  Filters (style, layout, colour; max 4), Pages tab. Filters live in the URL. Header links: `src/components/site-header.tsx`,
  `agents-dialog.tsx` ("For AI agents"). Phone dropdowns: `src/components/filter-dropdown.tsx` (under 640px). Account slot: `header-account.tsx`.
- Data endpoints: `/showcase.json`, `/references.json`, `/pages.json`, `/site/{id}.md`, `/designs.md`, `/designs.zip`,
  `/llms.txt`. Data cache is 10 minutes (`unstable_cache`); clear with `node --env-file=.env.local scripts/clear-cache.ts`
  (CI cannot: no REVALIDATE_SECRET secret).
- Items have `status` listed or hidden, a generated `kind` (website or tools), `unhide_batch`, and a staff-pick flag.
  Three.js (384) and Apple Design Awards (179) stay hidden on purpose.

## How it runs
- Daily captures: Windows Task Scheduler "Openrefs daily captures" (11:30 local) and `.github/workflows/daily-captures.yml`
  (07:00 UTC schedule). Edge function `showcase-refresh` runs 03:00 UTC (The FWA and Lapa Ninja off). New sites from the
  refresh are inserted as `hidden`.
- Nightly promotion: `scripts/promote-nightly.mjs`, settings in `scripts/promote.config.json` (25 a night, 2,000 total,
  `enabled:false` pauses). Picks the best hidden websites, runs live checks (no category, left the stored domain, dev or
  preview host, parked/404/archive title, spam, parked page all skip), tags `unhide_batch = <date>-nightly`, logs to `tmp/promote.log`.
  Reverse a batch: `update showcase_items set status='hidden' where unhide_batch='<batch>'`, then clear the cache.
- Images: Cloudflare Pages (thumbs, thumbs-sm, details) plus R2. A changed capture needs a NEW image path (Pages caches a
  year). `cdn/` (1.1 GB mirror) exists only on the PC: never run `scripts/cdn-sync.ts` without it.
- Local preview: `C:\Projects\.claude\launch.json` has `ref-index` (dev) and `ref-index-prod` (port 3001, after `pnpm build`). Commands: `pnpm lint`, `typecheck`, `build`.
- `tmp/` is local scratch (untracked): old superseded capture batches deleted 2026-11-30 (about 2.3 GB; their images live in `cdn/` and on Cloudflare). Still there and safe to remove if disk is needed: `tmp/ai-categorize` (205 MB, finished API job), older `showcase-details-v4..v8`, `details-v2-*` retries.
- Local-only, untracked on purpose: `.claude/skills` (web-design-guidelines, ui-ux-pro-max), `.claude/launch.json`, `tmp/`.

## Decisions that still matter
- The owner has no API/token budget: no automated note-writing or tagging with the API; design notes by hand only.
- The directory links out only; the screenshots are our own captures.
- Models (rule changed 2026-12-10): Opus plans and coordinates, Sonnet subagents do the work, Haiku for simple checks.
- Browser: built-in pane by default; `agent-browser` only for bulk or parallel browsing.

## Known issues
- Grids (429) and a few JS-only sites (Noomo, Stone and Style) capture flat after the hero; their notes are short.
- Pollen stays hidden: its home page is a 404. (This, Martin Laxenaire, IAD Lab, Stripe Press are listed with good captures.)

## Lessons (Windows)
- Write scripts and SQL generators to files; long one-line commands, several heredocs, or apostrophes inside a heredoc can
  fail to parse. node cannot spawn `node_modules/.bin/supabase` directly (run via bash) or find global npm commands.
- Queries that don't filter `status = 'listed'` include hidden items.
- The preview pane can't measure frame rate or `innerWidth` while hidden; use headless Playwright scripts instead.
