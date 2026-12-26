# Progress

Read this at the start of every session. Rewrite "Resume here" after each task (replace it, don't append),
and keep the whole file under about 100 lines. Older history is in git: `git show 37a5b74:docs/progress.md`.

## Resume here (2026-12-26; everything committed and pushed)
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
- 50-site description trials done (`scripts/describe-sites.ipynb`, now Qwen3-VL 8B on an L4 or A100; review page `tmp/description-trial-3.html`).
  Colours, picture and layout read right by eye. Lettering, scored against 42 labels made by eye (`tmp/describe-score.mjs`): 4B 30/42 (it just says
  sans), 8B with a serif hint 8/42 (the hint broke it), 8B asked neutrally 28/42 and 29/42; no better than always answering sans (28/42). Where
  both list orders agree it is 19/22, but that covers only half the sites. The "phrases" are often page text, so drop them.
  Suggested next, needs a yes: describe the ~2,412 websites with colours, picture, layout and mood only, plus lettering only where both
  answers agree and it isn't plain sans, then add that text to search. 5.2 s a site on an L4 with phrases (about 3.5 hours; less without).
- Colab balance: 197.39 of 200 units, disconnected. A100 costs 9.59 units an hour; the L4 rate was not read.
- To check (seen in the trial): Rally and Clockwise show closing notices, Bento now shows Linktree, Fontsmith shows Monotype.
- Later Colab ideas (ask first): tag and category suggestions, similar pages, scoring hidden sites for nightly promotion.
- Nightly promotion now rejects spam (gambling etc.) and parked pages: `scripts/live-check.mjs`, used by `promote-nightly.mjs`.
  Tested 2026-12-17 on 2,309 saved addresses (only real problems flagged) and on the next 150 candidates (25 still pass).
  First real run is the next nightly: look for "spam" / "parked" in `tmp/promote.log`.
- Tidy-up done (2026-12-17, owner approved): hidden for good: Vincent Tavano, CHRISTOPHER IRELAND CREATIVE (duplicate), Unmoth,
  Qatalog, Alden, Dimension. Avant Mater now links to www.avantmater.com. Undo: `tmp/dec17c-undo.sql` (PC only), then clear the cache.
- Full site check done (2026-12-17, all 3,129 listings; checker: `tmp/site-health.mjs`, PC only): 15 more hidden (Moderne hijacked by
  gambling spam, 14 dead or closed). Undo: `tmp/dec17b-undo.sql`, then clear the cache. To hide a site for good ALSO set
  `reviewed_at = now()`: nightly promotion relists hidden sites without it (set on all 26 hidden this day).
  Not confirmed, they block automated visits: Laravel, Amrit Palace, Warren & Mahoney, Verba, Akson.
- Category review done (data only, owner approved 2026-12-17): 55 fixes applied, 11 sites hidden (10X HUB was hijacked by gambling
  spam; the others were dead, for sale, or had a broken certificate). Undo: `tmp/dec17-undo.sql` (PC only), then clear the cache.
  Five moved to the tools list (Editorial New, PP Neue Montreal, Pryzm, ASCII Magic, Craftwork). Left alone: ViV Management,
  Standout as a Web Designer, Dul Zorigoo (uncertain), and 34 sites with no category (mostly local services, or too little text).
- Now 3,041 websites and 67 tools listed. Daily jobs healthy. Nightly promotion still adds 25, but skips are rising
  (23 on Dec 4, 97 on Dec 17; mostly no category or redirects to another domain), so the hidden pool is thinning.
- Pages cards on phones (commit 49b0967): `cdn-sync` also makes `<name>@1280.webp` (1280px 16:10 top crop) in
  openrefs-thumbs-sm (15,920 of 20,000 files); /pages.json has `cropUrl`; srcSet = smallUrl 720w, cropUrl 1280w (only when
  both exist), original stays src/onError. iPhone 13 first 48 cards: 4,035 KB → 1,583 KB; desktop 732 KB; no errors.
- Static home: SHELVED by the owner (2026-12-11). Kept as local branch `static-home` (3197df7, 255cd7e; worktree removed).
  / prerenders the default view (revalidate 600) and reads filters from the URL on the client; search stays server-side.
  Results match production, but local mobile Lighthouse TBT rose to ~1,100 ms (score ~70–77 vs 81–95 baseline; LCP same),
  and filtered links hide the list ~0.3 s and show the default list without JS. Home stays rendered per request.
- Earlier (2026-12-10): domain moved to openrefs.vercel.app (old address 308s; Google/email sign-in work). Deploy
  `showcase-refresh` from the dashboard Code tab (CLI token lacks `edge_functions_read`). Speed work (a8124af): static
  header, ISR site pages, 24 home cards + auto-load; mobile Lighthouse site page 99, home 93–98. Phones: one sticky
  sideways-scrolling toolbar row, 44px targets. Pages cards use 720px copies (7adde68).
- Next (ideas, ask first):
  1. Around 2026-12-21: recheck Tilton, Collage (still 522 late on 12-17) and /zeroz Brand Site (maintenance); ask before hiding.
     The 95 addresses that redirect to a new domain still work (list in `tmp/health-1.txt`); updating them is optional.
  2. The one-off scripts are kept on purpose (they never ship). Nothing to do.

## What is live
- https://openrefs.vercel.app (old ref-index.vercel.app redirects with a 308) (Next.js on Vercel, Supabase Tokyo project `kolzsxfgqodulzteocnd`). 3,041 listed websites
  plus 67 UI libraries and tools (2026-12-17; grows nightly); 425 "top picks" (staff picks). About 321 curated sites have design notes and inner pages;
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
  preview host, parked/404/archive title, spam, parked page all skip), tags `unhide_batch = <date>-nightly`, logs to `tmp/promote.log`.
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
