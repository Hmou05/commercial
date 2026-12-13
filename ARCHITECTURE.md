# Architecture Overview

This document describes the system **as implemented** (updated 2026-12-13).

```mermaid
flowchart LR
  subgraph Clients[Clients]
    Browser[Web Browser (Next.js React UI, French)]
  end

  Browser -->|HTTPS| Next[Next.js 16 App Router<br/>(Server Components + Server Actions)<br/>(TypeScript)]

  Next -->|node-postgres queries / server actions| AppServer[App Server / Node Runtime]

  AppServer -->|reads/writes| DB[(PostgreSQL 16)]
  DB -->|business logic| Triggers[PL/pgSQL triggers & functions<br/>(document numbering, stock sync,<br/>WAC, payment status, audit)]

  AppServer -->|in-process Map| MemoryCache[Module-level caches<br/>(per-process, ephemeral)]

  CI[GitHub Actions<br/>(lint, typecheck, unit tests,<br/>DB smoke tests, build)] --> Next

  subgraph Users[User Roles]
    Admin[Admin]
    Manager[Manager]
    Sales[Sales]
    Warehouse[Warehouse]
  end

  Admin --> Browser
  Manager --> Browser
  Sales --> Browser
  Warehouse --> Browser

  classDef infra fill:#f9f,stroke:#333,stroke-width:1px;
  class AppServer,DB,Triggers,MemoryCache,CI infra;
```

## What actually exists

- **Next.js 16.1.6 / React 19 / TypeScript (strict)** — App Router, server actions for all
  document writes, `node-postgres` via a pooled connection (`lib/db.ts`), with an
  `AsyncLocalStorage`-backed `withTransaction()` so multi-statement writes are atomic.
- **PostgreSQL 16** — `scripts/schema.sql` is the single source of truth
  (41 tables, 13 enums, 38+ indexes) plus:
  - document numbering via sequences + BEFORE-INSERT triggers;
  - partner snapshotting on documents (name/address frozen at creation);
  - unified stock sync on item rows and stock application on document-header
    status changes (`draft→validated`, `pending→received`), including kit
    expansion and weighted-average-cost updates on purchase intake;
  - payment status triggers (`amount_paid`, `unpaid/partial/paid`);
  - an audit trigger writing old/new row values on ~20 tables;
  - `fn_mark_overdue_invoices()` for overdue marking — **not scheduled yet**.
- **Authentication** — custom credentials login: bcrypt (12 rounds), HMAC-signed
  session tokens with 7-day expiry (`lib/session-token.ts`, secret from
  `AUTH_SECRET`), login rate limiting, login events in `audit_logs`.
- **Caching** — none beyond Next's own request cache; the old in-process TTL map
  was removed with the dead-code sweep.
- **Data access** — two layers over the same `node-postgres` pool:
  raw parameterized SQL helpers (`lib/db.ts`, incl. `withTransaction()`) and a
  typed **Drizzle ORM** client (`lib/drizzle.ts`, schema introspected into
  `drizzle/schema.ts` via `pnpm db:pull`). Security-critical and new read/CRUD
  paths use Drizzle; money flows and trigger-heavy writes stay on raw SQL.
  `scripts/schema.sql` remains the database source of truth (triggers/views live
  only in SQL); `tests/drizzle-coverage.test.ts` fails CI if the typed schema
  drifts from it.

## Deliberately not present (yet)

The following were described by the original design documents but this
architecture does not include them: Redis, BullMQ/background workers, S3
storage, email/SMS/WhatsApp delivery (in-app + desktop notifications only),
and a PWA/mobile client. If any of these are added, update this file first.

## Database & migrations

- Fresh installs: Docker first boot runs `scripts/schema.sql`; the automated
  smoke test (`pnpm db:smoke`) drops and recreates a disposable database with it.
- Existing databases: upgrade scripts live in `scripts/_archive/` (p0-auth,
  p1-document-flows) and are applied once, in order.
