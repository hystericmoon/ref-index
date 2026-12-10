# Progress

Read this at the start of every session. Rewrite "Resume here" after each task (replace it, don't append),
and keep the whole file under about 100 lines. Older history is in git: `git show 37a5b74:docs/progress.md`.

## Resume here (2026-12-11; everything committed and pushed)
- Pages cards on phones (commit 49b0967): `cdn-sync` also makes `<name>@1280.webp` (1280px 16:10 top crop) in
  openrefs-thumbs-sm (15,920 of 20,000 files); /pages.json has `cropUrl`; srcSet = smallUrl 720w, cropUrl 1280w (only when
  both exist), original stays src/onError. iPhone 13 first 48 cards: 4,035 KB → 1,583 KB; desktop 732 KB; no errors.
- Categories (data, 2026-12-11): 38 blank sites got a category (84 → 46 blank; the rest were guesses, mostly local
  service businesses, plus 6 dead pages), 26 + 54 clear mislabels fixed (applied via `supabase db query --linked -f`).
  Fontsight became design-tools, so it moved to the tools list. Not applied, for the owner: low-confidence blanks in
  `tmp/blank-categories.tsv`, 57 medium/low in `tmp/mislabels-2.tsv` (Editorial New / PP Neue Montreal fit design-tools,
  not product). Listed websites are now 2,929.
- Static home: branch `static-home` (local only, worktree `C:\Projects\ref-index-static-home`, commits 3197df7, 255cd7e).
  / prerenders the default view (revalidate 600) and reads filters from the URL on the client; search stays server-side.
  Results match production, but local mobile Lighthouse TBT rose to ~1,100 ms (score ~70–77 vs 81–95 baseline; LCP same),
  and filtered links hide the list ~0.3 s and show the default list without JS. NOT merged: waiting on the owner.
- Earlier (2026-12-10): domain moved to openrefs.vercel.app (old address 308s; Google/email sign-in work). Deploy
  `showcase-refresh` from the dashboard Code tab (CLI token lacks `edge_functions_read`). Speed work (a8124af): static
  header, ISR site pages, 24 home cards + auto-load; mobile Lighthouse site page 99, home 93–98. Phones: one sticky
  sideways-scrolling toolbar row, 44px targets. Pages cards use 720px copies (7adde68).
- Next (ideas, ask first):
  1. Owner decides `static-home`: (a) shelve it (recommended: LCP gain is none, TBT worse locally), (b) push the branch
     for a Vercel preview and measure there, or (c) profile hydration first. Remove the worktree when done
     (`git worktree remove ../ref-index-static-home`).
  2. Owner: review the leftover category proposals in tmp/ (above); consider hiding the 6 dead blank sites.
  3. The one-off scripts are kept on purpose (they never ship). Nothing to do.

## What is live
- https://openrefs.vercel.app (old ref-index.vercel.app redirects with a 308) (Next.js on Vercel, Supabase Tokyo project `kolzsxfgqodulzteocnd`). 2,929 listed websites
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
