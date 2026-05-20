# Recordly

A web companion for Recordly — a free, creator-focused screen recorder with auto-zoom, cursor effects, backgrounds, annotations, and more. This workspace also contains the full Recordly Electron desktop app source.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `recordly/` — Original Recordly Electron desktop app source (screen recorder + video editor)
- `artifacts/api-server/` — Express API server
- `artifacts/recordly-app/` — React web app (Recordly web frontend)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)
- `lib/db/src/schema/index.ts` — Drizzle DB schema (projects table)
- `lib/api-client-react/` — Generated React Query hooks
- `lib/api-zod/` — Generated Zod validation schemas

## Architecture decisions

- Contract-first API: OpenAPI spec drives both server-side Zod validators and client-side React Query hooks via Orval codegen
- Projects stored in PostgreSQL with JSONB `project_data` field for flexible recording metadata
- Electron app (`recordly/`) is standalone — not a pnpm workspace package; it manages its own deps

## Product

- **Desktop**: Recordly is a screen recorder (Electron) with auto-zoom, cursor effects, background wallpapers, captions via Whisper, and a video export pipeline
- **Web**: A companion web app for managing and reviewing recorded projects via the API

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run codegen after changing `lib/api-spec/openapi.yaml`: `pnpm --filter @workspace/api-spec run codegen`
- Always run `pnpm --filter @workspace/db run push` after changing the DB schema
- The `recordly/` Electron app uses its own `npm` scripts — do not add it to the pnpm workspace
- `DATABASE_URL` must be set before the API server will start

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
