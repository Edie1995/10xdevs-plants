# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Greenie: a login-only web app for managing home/garden plant care (plant cards, care instructions, disease entries, seasonal watering/fertilizing schedules, care-action log, dashboard with urgency grouping). Product requirements live in `.ai/prd.md`; per-feature implementation plans (API endpoints, views, test plans) are in `.ai/*.md` and are worth reading before implementing or changing a feature.

Stack: Astro 5 (SSR, `output: "server"`) + React 19 islands, TypeScript, Tailwind 4, shadcn/ui, Supabase (Postgres + Auth), deployed to Cloudflare Pages via `@astrojs/cloudflare`. Node version from `.nvmrc` (22.14.0).

## Commands

```bash
npm run dev                 # Astro dev server on port 3000
npm run build               # production build into dist/
npm run lint                # ESLint (lint:fix to autofix); CI runs this first
npm run format              # Prettier

npm run test:unit           # Vitest (jsdom), all unit tests
npx vitest run tests/unit/plant-card.test.ts   # single test file
npx vitest run -t "test name"                  # single test by name
npm run test:unit:coverage  # what CI runs

npm run test:e2e            # Playwright; starts its own dev server on 127.0.0.1:4321
npx playwright test tests/e2e/create-plant.spec.ts
```

Husky + lint-staged run `eslint --fix` on staged `.ts/.tsx/.astro` and Prettier on `.json/.css/.md`.

## Environment

- App: `PUBLIC_SUPABASE_URL` / `PUBLIC_SUPABASE_KEY` (declared in `astro.config.mjs` env schema), falling back to `SUPABASE_URL` / `SUPABASE_KEY`. `src/db/supabase.client.ts` throws at import time if neither is set.
- E2E: loaded from `.env.test` (locally, not in CI) and needs `SUPABASE_URL`, `SUPABASE_KEY` (or `SUPABASE_PUBLIC_KEY`), `E2E_USERNAME_ID`, `E2E_USER_EMAIL`, `E2E_PASSWORD`. Tests run against a real Supabase project; `tests/e2e/global.teardown.ts` deletes the E2E user's plants and related rows after the run.

## Architecture

**Request flow / auth.** `src/middleware/index.ts` creates a per-request Supabase server client (`createSupabaseServerInstance`, cookie-based via `@supabase/ssr`), puts it on `locals.supabase` and the user on `locals.user`, and redirects unauthenticated requests on non-public paths to `/?toast=auth-required`. Public paths are `/`, `/auth/*`, `/api/auth/*`. In routes, always use `locals.supabase` (not the module-level `supabaseClient`), and import the `SupabaseClient` type from `src/db/supabase.client.ts`.

**Pages.** `src/pages/app/**.astro` are thin shells: they render `AppLayout` and mount one top-level React view with `client:load` (e.g. `DashboardView`, `PlantsListView`, `PlantView`, `NewPlantView`), passing the initial URL. The React views fetch data from the JSON API on the client.

**API layer.** `src/pages/api/**` endpoints (`export const prerender = false`, uppercase `GET`/`POST`/... handlers) follow a consistent pattern: Zod schemas for params/query/body → call a service in `src/lib/services/*` with `locals.supabase` → wrap results in the `ApiResponseDto<T>` envelope (`{ success, data, error: { code, message, details } }`). Services throw domain errors (e.g. `ResourceNotFoundError`, `DomainValidationError`) that routes map to HTTP statuses; Supabase errors are mapped too (401, 403/`42501` RLS denial, etc.). Endpoint contracts are documented in `README.md` (API section).

**Shared types.** `src/types.ts` holds DTOs/command types shared by API and frontend; `src/db/database.types.ts` is the generated Supabase schema type. Schema changes go in `supabase/migrations/` (timestamped SQL; RLS scopes data per `user_id`).

**Frontend layering.** React views → custom hooks in `src/components/hooks/` (data fetching, URL query state, drafts/editors, caches) → `src/lib/api/api-client.ts` (fetch wrapper returning `ApiResult<T>` with normalized `ApiErrorViewModel`). Pure mapping/formatting from DTOs to UI models lives in viewmodel modules under `src/lib/plants/` and `src/lib/dashboard/`; keep logic there (or in hooks) so it stays unit-testable. shadcn/ui primitives are in `src/components/ui/`.

**Scheduling.** Next watering/fertilizing dates and dashboard status/urgency are computed from seasonal schedules and the care log; the shared date logic (UTC date-only handling, status priority) is in `src/lib/services/care-schedule.utils.ts` and `src/lib/dashboard/schedule.utils.ts`.

## Testing conventions

- Unit tests live in `tests/unit/` (also picked up from `src/**/*.test.ts(x)`), use Vitest globals, React Testing Library, and the `@/` alias to `src/`. Setup in `tests/setup.ts`.
- E2E tests use the Page Object pattern (`tests/e2e/page-objects/`) and select elements via `data-test-id` (Playwright `testIdAttribute` is set to that, so use `getByTestId`). Some specs use screenshot snapshots (`*-snapshots/`).

## Project rules (from `.cursor/rules`, `.windsurfrules`, `.github/copilot-instructions.md`)

- Use `.astro` components for static content/layout; React only where interactivity is needed. No Next.js directives (`"use client"`).
- Put API business logic in `src/lib/services`, validate input with Zod, extract React logic into hooks in `src/components/hooks`.
- Prefer guard clauses / early returns for errors with the happy path last.
- Keep the directory layout (`src/layouts`, `src/pages`, `src/pages/api`, `src/db`, `src/lib`, `src/components`, `src/components/ui`, `src/assets`, `public`).
- A read-only `code-reviewer` subagent is defined in `.claude/agents/code-reviewer.md`.

## CI / deploy

- `.github/workflows/pull-request.yml` (PRs and pushes to `master`): lint → unit tests with coverage, plus Playwright E2E against the `integration` environment.
- `.github/workflows/master.yml` (manual `workflow_dispatch`): lint → unit → `npm run build` → `wrangler pages deploy dist` to Cloudflare Pages.
