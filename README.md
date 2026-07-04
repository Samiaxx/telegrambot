# Barigastaff Bot Admin

A web admin panel for a Telegram content automation bot — manages sources, channels, schedules, and AI rewriting settings.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `TELEGRAM_BOT_TOKEN` — Telegram bot HTTP API token
- Required env: `GEMINI_API_KEY` — Google Gemini API key for AI rewriting

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite + shadcn/ui + Tailwind CSS
- Telegram: `node-telegram-bot-api`
- Scraping: `cheerio` + `axios`
- Scheduling: `node-cron`
- AI: `@google/genai` (Gemini)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle table definitions (sources, channels, schedules, posts, settings)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/` — Bot logic (telegram.ts, gemini.ts, scraper.ts, scheduler.ts)
- `artifacts/admin-panel/src/pages/` — React admin panel pages

## Architecture decisions

- Bot runs in-process with the API server (no separate process needed for this scale)
- Schedules are managed via `node-cron` and reloaded from DB on any CRUD change
- Telegram bot initialized in polling=false mode (webhook-ready for production)
- AI rewriting calls Gemini directly using the user's own GEMINI_API_KEY
- All sources are fully configurable at runtime via the admin panel (no code changes needed)

## Product

- **Dashboard** — bot status (RUNNING/STOPPED), metrics (posts today/week/all-time, success rate, active sources/channels), recent activity log, manual trigger button
- **Sources** — add/edit/delete websites and Telegram groups; per-source fetch interval and AI rewrite intensity
- **Channels** — manage destination Telegram channels by ID
- **Schedules** — cron-based schedules linking a source to a channel
- **Posts Log** — paginated history of all published posts with original vs. rewritten text
- **Settings** — global bot controls (rewriting on/off, Gemini model, max posts/hour, image toggle)

## User preferences

- TypeScript / Node.js stack
- Gemini for AI rewriting (own API key)
- VPS/VDS deployment target

## Gotchas

- After any schema change: run `pnpm --filter @workspace/db run push` then restart the API server
- After any OpenAPI spec change: run `pnpm --filter @workspace/api-spec run codegen` then restart both workflows
- Bot uses `polling: false` — for production on VPS, you may want to switch to webhook mode
- Telegram group reposting requires the bot to be a member of the group (currently scraper-based; native TG forwarding can be added later)
