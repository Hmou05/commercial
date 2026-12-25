# Commercial ERP

A commercial management system (ERP) for a distribution business: sales and
purchasing document chains, inventory with multi-warehouse stock, partners,
products, finance, and a template-driven print/PDF pipeline.

Built with Next.js 16 (App Router), React 19, TypeScript strict, and
PostgreSQL 16 — where a large part of the business logic lives in **triggers**
rather than in application code.

> The UI is in French; the code, the specs, and this README are in English.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project layout](#project-layout)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Database and data model](#database-and-data-model)
- [House rules](#house-rules)
- [Commands](#commands)
- [Tests and CI](#tests-and-ci)
- [Working with AI agents](#working-with-ai-agents)
- [License](#license)

---

## Features

### Sales (document chain)

`quote → delivery note → invoice → payment`, plus returns and a journal.

- **Quotes** with customer-specific pricing and acceptance workflow.
- **Delivery notes (BL)** — stock leaves on validation, not on creation.
- **Invoices** — tax computed once, server-side, at the line-item level.
- **Payments** — allocation against invoices, partial payments, overpayment
  validation, cheque and LCN settlement.
- **Returns** — automatic stock reversal.
- **Journal** — chronological view of everything posted.

### Purchasing (mirrored chain)

`purchase order → delivery note → invoice → payment`, plus supplier returns.

- **Orders** to suppliers, **reception notes** with quantity validation,
  **supplier invoices**, **payments**, and **supplier returns**.
- Weighted average cost (WAC) reprices on purchase intake.

### Inventory

- **Multi-warehouse stock** with a per-warehouse quantity view.
- **Stock movements** — every in and out, with its source document.
- **Stock adjustments** — manual corrections, with composed (kit) products
  expanded into their components.
- **Low-stock alerts** on the dashboard.
- Stock availability is enforced by a trigger: an oversized movement is
  rejected with `Insufficient stock` at commit time.

### Products and partners

- **Product catalog** — simple, composed (kit), and service products, with
  tax, pricing (fixed or percentage), and a price history.
- **Customers and suppliers** — ICE/RC identifiers, coordinates, balances,
  contact details.
- **Workers** — staff, roles, and salary tracking.
- **Projects** — group documents around a customer project.

### Finance and reporting

- **Finance hub** — cash-flow forecast, payments report.
- **Budgets** by category, **analytics** dashboards (Recharts), and
  **reports**.
- **Import / export** of partner and product data.

### Document templates (print engine)

- A **visual template builder** — compose a print sheet from blocks
  (`company_header`, `document_title`, `info_boxes`, `items_table`, `totals`,
  `amount_words`, `document_summary`, `payment_details`, `payment_bank`,
  `signatures`, `notes`, `legal_footer`).
- **Themes** (classic / minimal) and per-block options, previewed live.
- The same engine renders `window.print` and the **PDF snapshot** (jsPDF +
  html2canvas), so a receipt and a quote share one implementation.

### System

- **Session auth** with HMAC-signed, expiring tokens, bcrypt password
  hashing, and login rate limiting.
- **Roles**: `ADMIN`, `MANAGER`, `SALES`, `WAREHOUSE` — one list shared by the
  API and the UI (`lib/user-roles.ts`).
- **Audit log** of every change.
- **Focus mode** — pin one customer or supplier so every form preselects it.
- **Route planner** tool — nearest-neighbour tour optimisation over customer
  and supplier stops, with an OSRM road matrix when available and a
  great-circle fallback offline.
- **Command palette** and **keyboard shortcuts**.
- **Notifications** (in-app, with scheduled delivery) and **webhooks**.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) — App Router, React 19, Turbopack |
| Language | TypeScript (strict) on Node 22 |
| Styling | [Tailwind CSS 4](https://tailwindcss.com/) |
| UI kit | [shadcn/ui](https://ui.shadcn.com/) "new-york" on [Radix UI](https://www.radix-ui.com/) |
| Tables | [TanStack Table](https://tanstack.com/table) |
| Charts | [Recharts](https://recharts.org/) |
| Maps / PDF | [MapLibre GL](https://maplibre.org/), jsPDF + html2canvas |
| Validation | [Zod](https://zod.dev/), React Hook Form + resolvers |
| Database | PostgreSQL 16 — business logic in triggers |
| Data access | [Drizzle ORM](https://orm.drizzle.team/) over one `pg` pool, plus raw parameterized SQL |
| Auth | Custom session auth (`lib/auth.ts`) — no NextAuth |
| Tests | [Vitest](https://vitest.dev/), Playwright |

---

## Project layout

```
app/
  (auth)/login/            login page
  (dashboard)/dashboard/   the app, one folder per module
    sales/  purchase/      the two mirrored document trees
    products/ customers/ suppliers/ workers/ warehouses/
    inventory/ finance/ budgets/ analytics/ reports/ tasks/
    projects/ tools/ focus/
    settings/              templates, users, tax, categories, audit logs, …
  (dashboard)/api/          JSON route handlers the client components call
components/
  ui/                      shadcn primitives (new-york)
  documents/               shared line-item table, print engine, selectors
  layout/ export/ focus/ notifications/ auth/
lib/
  db.ts                    pg pool + query() + withTransaction()
  drizzle.ts               typed Drizzle client (getDb())
  auth.ts session-token.ts session helpers
  line-items-math.ts       the only money math for line items
  document-templates.ts    template spec + block registry (client-safe)
  document-template-store.ts  DB read for templates (server-only)
  document-status-manager.ts  legal status transitions
  user-roles.ts            the role codes, shared by API and UI
drizzle/schema.ts          GENERATED — never hand-edit
scripts/schema.sql         the single source of truth for the data model
docs/specs/                feature specs (NNNN-title.md)
tests/                     vitest unit tests
```

---

## Getting started

### Prerequisites

- Node.js **22** (matches the Docker image and CI)
- [pnpm](https://pnpm.io/) — the pinned version comes from `packageManager`
  in `package.json`
- PostgreSQL 16 (or Docker)

### Install

```bash
git clone https://github.com/Hmou05/Commercial.git
cd Commercial
pnpm install
```

Create a `.env` in the repository root (see [Environment variables](#environment-variables)):

```dotenv
DATABASE_URL="postgresql://postgres:<password>@localhost:5432/commercial_db"
AUTH_SECRET="<32+ random bytes — signs session tokens>"
POSTGRES_PASSWORD="<password>"        # used by docker-compose
ADMIN_INITIAL_PASSWORD="<password>"   # password of the seeded admin account
COOKIE_SECURE=false                   # set true when serving over HTTPS
```

Then start the dev server:

```bash
pnpm dev
```

Open <http://localhost:3000> and sign in with the seeded `admin` account
(password: `ADMIN_INITIAL_PASSWORD` — change it right after the first login).

### Docker

```bash
docker compose up --build
```

`docker-compose.yml` starts the app plus PostgreSQL 16. The database volume is
initialised from `scripts/schema.sql` on first boot, and the app reaches
Postgres through the `postgres` service name (not `localhost`, which would
point at the app container itself). Postgres is published on host port
`54943`; the app talks to it over the internal network. Credentials are
substituted from `.env` — never hardcode them in the compose file.

---

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | `postgresql://user:password@host:5432/commercial_db` |
| `AUTH_SECRET` | yes | HMAC key that signs session tokens (32+ random bytes) |
| `POSTGRES_PASSWORD` | docker | password the compose file injects into Postgres |
| `COOKIE_SECURE` | no | `true` when serving over HTTPS (defaults to `true` in production) |
| `ADMIN_INITIAL_PASSWORD` | no | password of the seeded `admin` account |
| `CRON_SECRET` | no | shared secret for the notification cron worker |
| `WEBHOOK_SECRET` | no | shared secret for inbound webhooks |
| `NEXT_PUBLIC_OSRM_URL` | no | OSRM server used by the route planner for real road distances |

`AUTH_SECRET` falls back to a **random per-process key** when unset, which
invalidates every session on restart — fine for development, never for
production.

---

## Database and data model

`scripts/schema.sql` is the **single source of truth**: 44 tables, 63
triggers, 3 views. It is destructive (drop + create) and is used for fresh
installs and by the automated smoke test.

- **Triggers carry the business logic.** Document numbering, stock movement,
  kit expansion, WAC repricing, payment status recomputation and audit rows
  all fire in Postgres. Before writing an `INSERT`/`UPDATE`/`DELETE` by hand,
  know which triggers will fire — trigger errors (for example
  `Insufficient stock`) surface as query errors in the server action.
- **Ids are UUID v4** everywhere, in TypeScript as plain strings. Never
  `Number()` an id and never cast it to `::int[]`; receipt and document
  numbers stay integer sequences. The old integer ↔ UUID mapping lives in
  `migration_archive.migration_id_map` on the live database.
- **`drizzle/schema.ts` is generated** by `pnpm db:pull` (introspection) and
  never hand-edited. The command refuses to write when the schema has drifted
  from `scripts/schema.sql`.
- **One pool, two access styles.** New read and CRUD paths use Drizzle
  (`getDb()`); money flows and writes next to triggers stay on raw
  parameterized SQL (`query()`). Multi-statement writes are wrapped in
  `withTransaction()` — never create your own `pg` client.

### Migrations

`scripts/schema.sql` rebuilds a database from scratch. For an **existing**
database, apply the archived upgrade scripts in order:

```bash
psql "$DATABASE_URL" -f scripts/_archive/migration-p0-auth.sql
psql "$DATABASE_URL" -f scripts/_archive/migration-p1-document-flows.sql
```

Newer, targeted migrations live next to it as `scripts/migration-*.sql`
(`migration-uuid-pks.sql`, `migration-customer-projects.sql`,
`migration-partner-coordinates.sql`).

---

## House rules

These are the conventions the codebase holds itself to. `AGENTS.md` is the
authoritative version, and per-area `AGENTS.md` files add the local rules
(e.g. `app/(dashboard)/dashboard/AGENTS.md` for the document flow).

- **Business logic lives in Postgres triggers**, not in TypeScript.
- **Server actions** are one `actions.ts` per area, each checks the session
  first, returns a `{ success, error }` envelope instead of throwing, calls
  `revalidatePath()` after writes, and recomputes totals from quantity and
  price on the server. Client-side sums are never trusted.
- **Pages are server components** that query directly and pass rows to a
  `*-client.tsx` component. Forms are client components that post `FormData`
  to a server action.
- **Every input, select and textarea is controlled** for its whole lifetime.
  Form state starts defined (`""` or a real value, never `undefined`); coerce
  `undefined` to `""` before it reaches `value`. `defaultValue` is reserved
  for fields that never rebind.
- **Money** is `NUMERIC` in the database and a plain JavaScript number in the
  app, with no rounding layer (`lib/line-items-math.ts`). Totals are always
  recomputed on the server.
- **Status pills** go through `components/ui/status-badge.tsx`.
- **Dates** are displayed `dd/MMM/yyyy` in French locale; machine formats stay
  `yyyy-MM-dd`. Use `components/ui/date-picker.tsx`, never a native
  `<input type="date">`.

---

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Development server on port 3000 |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build (`0.0.0.0:3000`) |
| `pnpm test` | Vitest unit tests |
| `pnpm test:watch` | Vitest in watch mode |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm db:smoke` | Rebuild the schema in `scripts/schema.sql` and assert the triggers (**destructive**) |
| `pnpm db:pull` | Regenerate `drizzle/schema.ts`; refuses on drift |

---

## Tests and CI

`pnpm test` runs the unit suite: session tokens, document template specs,
line-item money math, print data, route optimisation, and the users API
contract. `pnpm lint` and `pnpm typecheck` must stay clean.

GitHub Actions (`.github/workflows/ci.yml`) runs three jobs on every push and
pull request to `main`:

1. **Lint · typecheck · unit tests** on Node 22.
2. **Schema & trigger smoke test** against a disposable PostgreSQL 16 service
   — it drops and recreates the database from `scripts/schema.sql`, then
   asserts the triggers behave.
3. **Next.js build**.

---

## Working with AI agents

The project ships its own agent context:

- [`AGENTS.md`](./AGENTS.md) — the stack, the rules, and the links below.
  [`CLAUDE.md`](./CLAUDE.md) points at it.
- **Per-area context** — `app/(dashboard)/dashboard/AGENTS.md` documents the
  sales/purchase document flow.
- **Skills** under [`.agents/skills/`](./.agents/skills): shadcn, PostgreSQL
  best practices, Vitest, and a set of design skills (system design, API
  design, data storage, caching, consistency, scheduling, observability,
  resilience, messaging, requirements scoping). They are mirrored to
  `.claude/skills/` by the skills CLI.
- **Specs** — feature specs are written as `docs/specs/NNNN-title.md`.

`conception/` holds historical design notes. It is superseded — ignore its
NextAuth, Prisma and Redis references.

---

## License

Private and confidential. All rights reserved.
