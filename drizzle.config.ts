import { defineConfig } from "drizzle-kit"

// The database is the source of truth (scripts/schema.sql owns triggers,
// functions, views and seed data). Schema definitions are introspected from a
// database built by schema.sql:
//   1. load scripts/schema.sql into a database
//   2. pnpm db:pull  (drizzle-kit pull) → regenerates drizzle/schema.ts
// Never hand-edit drizzle/schema.ts.
export default defineConfig({
  dialect: "postgresql",
  schema: "./drizzle/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
