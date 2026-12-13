// Post-pull fixup for drizzle/schema.ts (wired into `db:pull`).
//
// drizzle-kit pull cannot map the `bytea` column type and emits an invalid
// `unknown("<col>")` call (there is no `unknown` helper in
// drizzle-orm/pg-core), which breaks `tsc` and `next build`. Until kit maps
// bytea natively this script, on every pull:
//   1. rewrites every `x: unknown("col")` column to `x: bytea("col")`,
//   2. adds the `customType` import if the pg-core import lacks it,
//   3. adds the bytea customType definition if it is missing.
// Every step checks the current file, so interleaved or repeated runs are safe.

import fs from "node:fs"

const file = "drizzle/schema.ts"
let source = fs.readFileSync(file, "utf8")

const BYTEA_COLUMNS = [...source.matchAll(/(\w+): unknown\(/g)]
if (BYTEA_COLUMNS.length === 0) {
  console.log(`${file}: no unknown() bytea columns — nothing to do.`)
  process.exit(0)
}

// 1. Rewrite the columns.
source = source.replace(/(\w+): unknown\(/g, "$1: bytea(")

// 2. Ensure the customType import exists.
if (!/import \{[^}]*\bcustomType\b[^}]*\} from ["']drizzle-orm\/pg-core["']/.test(source)) {
  const pgCoreImport = source.match(/import \{[^}]*\} from ["']drizzle-orm\/pg-core["']/)
  if (!pgCoreImport) {
    console.error(`${file}: no drizzle-orm/pg-core import found — drizzle-kit output changed?`)
    process.exit(1)
  }
  source = source.replace(
    pgCoreImport[0],
    `${pgCoreImport[0]}\nimport { customType } from "drizzle-orm/pg-core"`,
  )
}

// 3. Ensure the bytea customType definition exists (insert after the last import).
if (!/const bytea = customType/.test(source)) {
  const BYTEA_DEF = `
// drizzle-kit emits \`unknown("col")\` for bytea columns, which does not exist;
// replace it with an explicit custom type.
const bytea = customType<{ data: Buffer; notNull: false; default: false }>({
  dataType() {
    return "bytea"
  },
})
`
  const importMatches = [...source.matchAll(/^import .*$/gm)]
  const lastImport = importMatches[importMatches.length - 1]
  if (!lastImport) {
    console.error(`${file}: no import statements found — drizzle-kit output changed?`)
    process.exit(1)
  }
  const insertAt = lastImport.index + lastImport[0].length
  source = source.slice(0, insertAt) + "\n" + BYTEA_DEF + source.slice(insertAt)
}

fs.writeFileSync(file, source, "utf8")
console.log(
  `${file}: fixed ${BYTEA_COLUMNS.length} bytea column(s): ${[...new Set(BYTEA_COLUMNS.map((m) => m[1]))].join(", ")}`,
)
