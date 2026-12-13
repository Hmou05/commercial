# CMS - Commercial Management System

A powerful and modern ERP / Commercial Management system built with Next.js, 
designed for efficiency, visual excellence, and ease of use.

## 🚀 Features

### 📊 Sales Management
- **Quotes**: Create and manage professional quotes for customers.
- **Delivery Notes (BL)**: Validate and track shipments.
- **Invoices**: Comprehensive invoicing with premium A4 print templates.
- **Payments**: Track customer payments and maintain balances.
- **Returns**: Handle sales returns with automatic stock adjustment.

### 🛒 Purchasing Management
- **Purchase Orders**: Manage orders to suppliers.
- **Reception Notes**: Track incoming goods and validate quantities.
- **Supplier Invoices**: Manage accounts payable and supplier billing.
- **Returns**: Simplify returning products to suppliers.

### 📦 Inventory & Stock
- **Real-time Stock**: Monitor stock levels across multiple warehouses.
- **Movements**: Detailed history of all stock ins and outs.
- **Multiple Warehouses**: Manage inventory across different physical locations.
- **Product Catalog**: Categorized product management with tax configuration.

### 👥 Partner & Team Management
- **Customers & Suppliers**: Centralized database with ICE, RC, and contact details.
- **Workers**: Employee management including roles and salary tracking.

### ⚙️ System Features
- **Audit Logs**: Track every change made in the system for security and accountability.
- **Dynamic Settings**: Configure company branding, tax rates, and system preferences.
- **Premium Printing**: Professional A4 PDF/Print templates for all documents.

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **Frontend**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 4.0](https://tailwindcss.com/)
- **UI Components**: [Radix UI](https://www.radix-ui.com/), [shadcn/ui](https://ui.shadcn.com/)
- **State & Tables**: [TanStack Table](https://tanstack.com/table)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Database**: PostgreSQL 16 (raw `node-postgres`, trigger-driven business logic)

## 🏁 Getting Started

### Prerequisites
- Node.js 20+ (22 recommended; it matches the Docker image and CI)
- [pnpm](https://pnpm.io/) as the package manager
- PostgreSQL 16

### Installation

1. Clone the repository:
   ```bash
   git clone [repository-url]
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Configure environment variables — create a `.env` file in the root:
   ```
   DATABASE_URL="postgresql://postgres:<your-password>@localhost:5432/commercial_db"
   AUTH_SECRET="<32+ random bytes — signs session tokens>"
   POSTGRES_PASSWORD="<your-password>"   # used by docker-compose
   COOKIE_SECURE=false                   # set true when serving over HTTPS
   ```

4. Run the development server:
   ```bash
   pnpm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Docker

`docker compose up` builds the app and starts PostgreSQL 16. The database volume is
initialised from `scripts/schema.sql` on first boot, and the app reaches Postgres
through the `postgres` service name. Credentials come from `.env` via variable
substitution — never hardcode them in the compose file.

### Database schema & migrations

`scripts/schema.sql` is the single source of truth and is destructive (drop + create);
it is used for fresh installs (Docker first boot) and by the automated smoke test
(`pnpm db:smoke` — only point it at a disposable database). For an **existing**
database created before 2026-12-13, apply the archived upgrade scripts in
`scripts/_archive/` (p0-auth, then p1-document-flows).

### Data access

Queries run through the same connection pool two ways: raw parameterized SQL
(`lib/db.ts`) and a typed [Drizzle ORM](https://orm.drizzle.team/) client
(`lib/drizzle.ts`). The Drizzle schema (`drizzle/schema.ts`) is **generated** by
introspection — `pnpm db:pull` — and never hand-edited; a CI test fails when it
drifts from `scripts/schema.sql`.

### Tests & CI

`pnpm test` runs unit tests (session tokens, document math). `pnpm lint` and
`pnpm typecheck` must stay clean; GitHub Actions (`.github/workflows/ci.yml`)
runs lint + typecheck + unit tests, a real-Postgres schema/trigger smoke test,
and a Next.js build on every push and pull request.

## 📄 License

This project is private and confidential.
