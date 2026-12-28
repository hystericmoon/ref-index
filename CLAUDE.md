# Openrefs

A public, searchable directory of well-designed websites (about 3,000 curated references, plus
67 UI libraries and tools, plus single-page screenshots by page type), and a private,
taggable library of UI screenshots under `/library`. Live at https://openrefs.hahostudio.id.
Current state, next steps and how the jobs run: `docs/progress.md` (read it first).

## Stack
- Next.js (App Router) + TypeScript, strict mode
- Tailwind CSS + shadcn/ui (components live in `src/components/ui`, edit freely)
- Supabase (hosted, Tokyo ap-northeast-1; no local DB): Postgres, Auth, Storage (bucket `screens`),
  row-level security on every table. Keys: publishable key in the browser, secret key
  only in server code and `.env.local`, never committed
- sharp for thumbnails (WebP, 480px wide); directory pictures on Cloudflare Pages and R2
- Search: Postgres full-text + pg_trgm. No external search service
- Hosting: Vercel (a push to main deploys)

## Layout
- `src/app` routes · `src/components` UI · `src/lib` data access and helpers · `scripts` capture and nightly jobs
- `supabase/migrations` SQL migrations (never edit an applied migration; add a new one)
- `docs/` progress (start here), legal drafts, cloud handover, mockups

## Conventions
- Server Components by default; `"use client"` only for interactive pieces
- Data access through `src/lib/db/*`, never raw Supabase calls inside components
- Filter and search state lives in the URL (searchParams), so views are shareable
- Accessibility is part of done: keyboard reachable, visible focus, labelled controls,
  WCAG AA contrast, 44px touch targets on mobile
- Copy: plain, active voice, name things the way users do

## Commands
- `pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm typecheck` (Windows, PowerShell)
- `pnpm supabase db push` applies new migrations to the hosted project

## Working rules
- Models: Opus plans and coordinates; Sonnet subagents do the work (Haiku for simple lookups and checks).
  Always set the subagent model explicitly. At most 3 subagents at a time. Don't poll for background work.
- Read only the files the task needs. Don't scan the whole repo.
- After each task: run lint, typecheck and build, rewrite the "Resume here" section of
  `docs/progress.md` (replace it, keep the file under ~100 lines), commit and push.
- Plan anything beyond the asked task and ask before building. Don't deploy or change data without a yes.
- The owner has no API budget: never ask for an API key or add automated API-based writing.
- Start of a session (or when told "continue"): read `docs/progress.md`, brief the owner in a few
  lines from "Resume here", then do its first "Next" item.
- When the owner says they will clear the session: save progress, commit and push, then reply with
  a one-line restart prompt, e.g. "Continue ref-index: read CLAUDE.md and docs/progress.md."
