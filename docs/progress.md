# Progress

Read this at the start of every session. Rewrite "Resume here" after each task (replace it, don't append),
and keep the whole file under about 100 lines. Older history is in git: `git show 37a5b74:docs/progress.md`.

## Resume here (2026-12-03; everything committed and pushed)
- Nightly promotion was broken 2026-11-30 to 12-03 (CI and PC both): `supabase db query` prints a text table unless it
  detects an AI agent, so the JSON parse failed. Fixed with `-o json` (parser takes a plain array or `{rows}`); also added
  to `backfill-showcase.ts`. Test scripts outside Claude Code with `env -u CLAUDECODE -u AI_AGENT`.
- Ran the fixed promotion by hand: batch `2026-12-03-nightly`, 25 promoted, 14 skipped with sensible reasons. Spot-checked
  all 25 thumbnails: 22 good; hid Blackbox (App Store page), MANIFESTO (black capture), Propel (now a login page) with
  `reviewed_at` set so they are not picked again. Added an app-store host check. Blank captures can't be caught by image
  entropy (minimal sites score lower), so no automatic check for those.
- Filters now match ANY pick inside a group, one from EACH group used (migration `20261203000100`, applied; `p_styles`
  elements are comma-joined group picks). Grid + Bento: 0 -> 37 top picks. Helper text updated in panel and dropdowns.
- Category row (desktop): left/right arrow buttons appear only when there is more that way; fades follow the edges.
- Scroll smoothness measured with headless Playwright (`tmp/scroll-perf.mjs`, `tmp/scroll-phone.mjs`, untracked): desktop
  1280x800 a steady 60 fps, no long frames. Phone 390px with 4x slower CPU ~30 fps, mostly paint/raster (headless has no
  GPU, so pessimistic); the same before and after today's change. Card prefetch now waits 150 ms of hover or a still touch
  (was instant: ~44 prefetches per wheel scroll, now ~30; swipes cancel). Network saving, not a measured fps gain.
- Grids retried 2026-12-03: still 429 for the browser capture, 200 for a plain request. Leave it; no workarounds.
- Preview tool note: it reads `C:\Projects\.claude\launch.json` (not the project's); "ref-index" there is the DEV server,
  "ref-index-prod" (added) is `next start` on 3001. Measure performance only on prod. preview_stop can leave the dev
  server running on 3000; check the port.
- Next:
  1. Confirm the 2026-12-04 runs pass: GitHub "Daily captures" (incl. "Promote more sites") and the PC task (11:30 local,
     `tmp/daily-captures.log`); then glance at that batch's thumbnails (contact-sheet script: `tmp/sheet.mjs`, untracked).
  2. Nothing else queued. Optional: check phone scrolling on a real device (the emulated number can't settle it).

## What is live
- https://ref-index.vercel.app (Next.js on Vercel, Supabase Tokyo project `kolzsxfgqodulzteocnd`). 2,747 listed websites
  plus 46 UI libraries and tools; 425 "top picks" (staff picks). About 321 curated sites have design notes and inner pages;
  the rest are a lighter tier (screenshot, tags, no note).
- Home (`src/app/page.tsx`, `directory.tsx`, `pages-panel.tsx`): switch, search, Top picks/Everything, category row,
  Filters (style, layout, colour; max 4), Pages tab. Filters live in the URL. Header links: `src/components/site-header.tsx`,
  `agents-dialog.tsx` ("For AI agents"). Phone dropdowns: `src/components/filter-dropdown.tsx` (under 640px).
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
- Local preview: `.claude/launch.json` has `dev` and `start`. Commands: `pnpm lint`, `typecheck`, `build`.
- Removed 2026-11-30 as dead (all in git history): Next starter svgs, old directory thumbnails (`public/sources`, `capture-sources.ts`, `lib/db/sources.ts`, `docs/sources.json`), `docs/showcase.json`, `curation-shortlist.tsv`, the home mockup, `ai-categorize.ts` and the Anthropic SDK dependency, `resolve-showcase-urls.ts`.
- `tmp/` is local scratch (untracked): old superseded capture batches deleted 2026-11-30 (about 2.3 GB; their images live in `cdn/` and on Cloudflare). Still there and safe to remove if disk is needed: `tmp/ai-categorize` (205 MB, finished API job), older `showcase-details-v4..v8`, `details-v2-*` retries.
- Local-only, untracked on purpose: `.claude/skills` (web-design-guidelines, ui-ux-pro-max), `.claude/launch.json`, `tmp/`.

## Decisions that still matter
- The owner has no API/token budget: no automated note-writing or tagging with the API; design notes by hand only.
- The directory links out only; the screenshots are our own captures.
- Browser: built-in pane by default; `agent-browser` only for bulk or parallel browsing.
- Home redesign: search stays on the page (not the header); Filters is a side panel; the toolbar is sticky from 768px up
  only; Pages is in-place so the tabs behave alike.

## Known issues
- Grids (429) and a few JS-only sites (Noomo, Stone and Style) capture flat after the hero; their notes are short.
- 5 homes stay hidden for blank captures (Pollen, This, Martin Laxenaire, IAD Lab, Stripe Press; Only was unhidden).
- Privacy policy and terms exist only as drafts (`docs/legal-drafts.md`); Google OAuth needs both published.

## Lessons (Windows)
- Write scripts and SQL generators to files; long one-line commands, several heredocs, or apostrophes inside a heredoc can
  fail to parse. node cannot spawn `node_modules/.bin/supabase` directly (run via bash) or find global npm commands.
- Queries that don't filter `status = 'listed'` include hidden items.
- The preview pane can't measure frame rate or `innerWidth` while hidden; use headless Playwright scripts instead.
