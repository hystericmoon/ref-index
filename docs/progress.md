# Progress

Read this at the start of every session. Rewrite "Resume here" after each task (replace it, don't append),
and keep the whole file under about 100 lines. Older history is in git: `git show 37a5b74:docs/progress.md`.

## Resume here (2026-12-10; everything committed and pushed)
- Domain move finished: live at https://openrefs.vercel.app; `ref-index.vercel.app` 308-redirects there (vercel.json).
  The old address is removed from Supabase redirect URLs and from the Google client origins and authorized domains.
  Google and email sign-in tested by the owner and work.
- `showcase-refresh` redeployed from the dashboard editor (user agent says Openrefs). The CLI token lacks
  `edge_functions_read`, so CLI deploys fail; use the dashboard Code tab (deployed code matched the repo).
- Speed (commit a8124af): header reads no cookies (account slot fills in from the browser via `currentAccount`), so
  /privacy and /terms are static and /site/[id] is ISR (10 min, x-vercel-cache HIT). Proxy skips Supabase without an
  `sb-…-auth-token` cookie. Home sends 24 cards (was 60) and auto-loads more near the end. Beam loads on first use,
  gooey switch and toaster when idle. Mobile Lighthouse after: site page 99 (LCP 1.9 s, was 83 / 4.6 s); home 93–98
  (LCP 1.8–2.7 s, TBT 130–220 ms; was 83 / 3.7 s / 300 ms; one noisy run scored 81).
- Phones: one sticky toolbar row (Collection + dropdowns, scrolls sideways), dropdowns open downward, intro paragraph
  and curation note hidden, agents link in the footer, site page no longer scrolls sideways, bigger card/tag text,
  44px targets. This replaces the old "sticky from 768px only" decision.
- Removed: ui/badge, an applied one-off SQL file, docs/legal-drafts.md (pages are live), two unused script variables.
- Pages tab (commit 7adde68): cards use 720px copies (`openrefs-thumbs-sm`) with the original as the 1280w choice and
  as the onError fallback. `cdn-sync` adds a copy for every tagged page capture; thumbs-sm is now 14,855 of its 20,000
  files. A full-page card went from ~620 KB to ~16 KB. Measured live (first 48 cards, headless): desktop 1440 at DPR 1
  loads 48 copies, 732 KB, no errors; iPhone 13 at DPR 3 picks the 1280w original for all 48 (4.0 MB, sharp screens),
  no broken images. Cards only set srcSet when `smallUrl` exists (old cached /pages.json has none).
- Next (ideas, ask first):
  0. Recommended first (no quality loss): phones at DPR 2-3 still pick the 1280w ORIGINAL on Pages cards, and a third of
     those (325 of 1,061) are full-page captures up to ~620 KB. Have `cdn-sync.ts` also make a 1280px 16:10 top crop
     (e.g. path `<name>@1280.webp` in openrefs-thumbs-sm; ~15,920 of 20,000 files after) and point the 1280w srcSet entry
     at it in `pages-panel.tsx`, keeping the original as the onError fallback. Run cdn-sync, deploy, re-measure on iPhone.
  1. Home is still rendered per request (filters in the URL). Could be made static with client-side filtering.
  2. The one-off scripts (designs-sql, import-sitemap-gallery, inventory-links, recapture-scroll, backfill-showcase,
     capture-inner-loose + inner-loose-sql, og-images + og-images-sql, extract-facts + facts-sql) are kept on purpose:
     they never ship to visitors. Nothing to do.
  3. Owner: say if more mislabels remain; the 84 blank-category sites by hand (optional).

## What is live
- https://openrefs.vercel.app (old ref-index.vercel.app redirects with a 308) (Next.js on Vercel, Supabase Tokyo project `kolzsxfgqodulzteocnd`). 2,747 listed websites
  plus 46 UI libraries and tools; 425 "top picks" (staff picks). About 321 curated sites have design notes and inner pages;
  the rest are a lighter tier (screenshot, tags, no note).
- Home (`src/app/page.tsx`, `directory.tsx`, `pages-panel.tsx`): switch, search, Top picks/Everything, category row,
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
  preview host, parked/404/archive title all skip), tags `unhide_batch = <date>-nightly`, logs to `tmp/promote.log`.
  Reverse a batch: `update showcase_items set status='hidden' where unhide_batch='<batch>'`, then clear the cache.
- Images: Cloudflare Pages (thumbs, thumbs-sm, details) plus R2. A changed capture needs a NEW image path (Pages caches a
  year). `cdn/` (1.1 GB mirror) exists only on the PC: never run `scripts/cdn-sync.ts` without it.
- Local preview: `C:\Projects\.claude\launch.json` has `ref-index` (dev) and `ref-index-prod` (port 3001, after `pnpm build`). Commands: `pnpm lint`, `typecheck`, `build`.
- Removed 2026-11-30 as dead (all in git history): Next starter svgs, old directory thumbnails (`public/sources`, `capture-sources.ts`, `lib/db/sources.ts`, `docs/sources.json`), `docs/showcase.json`, `curation-shortlist.tsv`, the home mockup, `ai-categorize.ts` and the Anthropic SDK dependency, `resolve-showcase-urls.ts`.
- `tmp/` is local scratch (untracked): old superseded capture batches deleted 2026-11-30 (about 2.3 GB; their images live in `cdn/` and on Cloudflare). Still there and safe to remove if disk is needed: `tmp/ai-categorize` (205 MB, finished API job), older `showcase-details-v4..v8`, `details-v2-*` retries.
- Local-only, untracked on purpose: `.claude/skills` (web-design-guidelines, ui-ux-pro-max), `.claude/launch.json`, `tmp/`.

## Decisions that still matter
- The owner has no API/token budget: no automated note-writing or tagging with the API; design notes by hand only.
- The directory links out only; the screenshots are our own captures.
- Models (rule changed 2026-12-10): Opus plans and coordinates, Sonnet subagents do the work, Haiku for simple checks.
- Browser: built-in pane by default; `agent-browser` only for bulk or parallel browsing.
- Home redesign: search stays on the page (not the header); Filters is a side panel; the toolbar is sticky at every width
  (one sideways-scrolling row on phones, since 2026-12-10); Pages is in-place so the tabs behave alike.

## Known issues
- Grids (429) and a few JS-only sites (Noomo, Stone and Style) capture flat after the hero; their notes are short.
- Pollen stays hidden: its home page is a 404. (This, Martin Laxenaire, IAD Lab, Stripe Press are listed with good captures.)

## Lessons (Windows)
- Write scripts and SQL generators to files; long one-line commands, several heredocs, or apostrophes inside a heredoc can
  fail to parse. node cannot spawn `node_modules/.bin/supabase` directly (run via bash) or find global npm commands.
- Queries that don't filter `status = 'listed'` include hidden items.
- The preview pane can't measure frame rate or `innerWidth` while hidden; use headless Playwright scripts instead.
