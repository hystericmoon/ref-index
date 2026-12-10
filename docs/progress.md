# Progress

Read this at the start of every session. Rewrite "Resume here" after each task (replace it, don't append),
and keep the whole file under about 100 lines. Older history is in git: `git show 37a5b74:docs/progress.md`.

## Resume here (2026-12-10; branch `openrefs-domain` committed locally, NOT pushed; main is pushed)
- Domain move to `openrefs.vercel.app` started. 2026-12-10 added in Vercel (ref-index project, Production, no redirect)
  next to `ref-index.vercel.app`; both serve the site (/, /llms.txt, /showcase.json return 200). `openrefs.com` is taken.
- Done on branch `openrefs-domain`: all 22 `ref-index.vercel.app` references in code and docs now say
  `openrefs.vercel.app` (llms.txt, layout metadataBase, references.json, agents dialog, designs.ts, scripts, CLAUDE.md,
  edge function user agent). Lint, typecheck, build pass. Do not merge or push before the domain works in Vercel, or
  llms.txt and metadata point at a dead address. `galleries.ts` change only takes effect after the edge function is redeployed.
- Next:
  1. Done 2026-12-10: Supabase site URL is now `https://openrefs.vercel.app`; redirect URLs are
     `https://openrefs.vercel.app/**`, `https://ref-index.vercel.app/**`, `http://localhost:3000/**`. Google OAuth client
     "Ref Index" origins now include `https://openrefs.vercel.app` (old one kept); consent-screen home/privacy/terms
     links point at openrefs.vercel.app; authorized domains: openrefs, supabase.co, ref-index. Next: merge
     `openrefs-domain` into main and push -> test Google and email sign-in, /privacy, /terms, /llms.txt, /showcase.json
     -> redirect old to new in `vercel.json` -> a week later remove the old address from Supabase and Google.
  2. Owner: say if more mislabels remain. Optional: phone scrolling on a real device; the 84 blank-category sites by hand.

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
