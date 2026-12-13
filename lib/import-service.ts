import { query, withTransaction } from "./db"

// CSV import engine for the three master-data tables. The original version
// wrote to tables that don't exist (import_history, customer, supplier) and
// logged per-row failures as success; this version targets the real schema,
// validates every row before touching the database, and reports exactly what
// happened: rows and errors list by line number.

export type ImportType = "customers" | "suppliers" | "products"

export interface ImportResult {
  success: boolean
  created: number
  failed: number
  errors: string[] // one entry per rejected row
  columns: string[] // required+optional columns for this type
}

export const IMPORT_COLUMNS: Record<ImportType, { required: string[]; optional: string[] }> = {
  customers: { required: ["name"], optional: ["type", "phone", "email", "address", "ice"] },
  suppliers: { required: ["name"], optional: ["type", "phone", "email", "address", "ice"] },
  products: { optional: ["stock_alert"], required: ["name", "buy_price_ht", "sell_price"] },
}

export function templateCsv(type: ImportType): string {
  const headers = [
    "name",
    ...(type === "customers" || type === "suppliers"
      ? ["type", "phone", "email", "address", "ice"]
      : ["buy_price_ht", "sell_price", "stock_alert", "tax_name"]),
  ]
  const sample: Record<ImportType, string[]> = {
    customers: ["Client Alpha SARL", "enterprise", "0600112233", "contact@alpha.ma", "Casablanca", "123456789012345"],
    suppliers: ["Fournisseur Industriel", "enterprise", "0522111111", "contact@fim.ma", "Casablanca", "111222333444555"],
    products: ["Tube PVC 32mm", "19.50", "25.00", "5", "TVA 20%"],
  }
  return [headers.join(","), sample[type].slice(0, headers.length).join(",")].join("\n")
}

/** RFC-4180-ish CSV split: handles quoted fields, escaped quotes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ",") {
      row.push(field)
      field = ""
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++
      row.push(field)
      field = ""
      if (row.length > 1 || row[0].trim() !== "") rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  // Final row without trailing newline
  row.push(field)
  if (row.length > 1 || row[0].trim() !== "") rows.push(row)

  return rows
}

function normalizeType(raw: string | undefined | null): "person" | "enterprise" | "association" {
  const v = (raw ?? "").trim().toLowerCase()
  if (["person", "personne", "particulier"].includes(v)) return "person"
  if (["association", "asso"].includes(v)) return "association"
  return "enterprise"
}

interface ValidRow {
  rowNo: number
  values: unknown[]
}

/** Validated + normalized rows ready to insert; rejected rows carry a reason. */
async function validateRows(
  type: ImportType,
  headers: string[],
  dataRows: string[][],
): Promise<{ valid: ValidRow[]; errors: string[] }> {
  // Resolve tax names once, in bulk.
  const taxNamesInFile = new Set<string>()
  if (type === "products") {
    for (const cells of dataRows) {
      const idx = headers.indexOf("tax_name")
      const v = idx !== -1 && idx < cells.length ? cells[idx].trim() : ""
      if (v) taxNamesInFile.add(v.toLowerCase())
    }
  }
  const taxMap = new Map<string, { id: number; rate: number }>()
  if (taxNamesInFile.size > 0) {
    const taxes = await query<{ id: number; name: string; rate: number }>(
      `SELECT id, name, rate FROM tax`,
    )
    for (const t of taxes) taxMap.set(t.name.toLowerCase(), { id: t.id, rate: Number(t.rate) })
  }

  const valid: ValidRow[] = []
  const errors: string[] = []

  for (let i = 0; i < dataRows.length; i++) {
    const cells = dataRows[i]
    const rowNo = i + 2 // header is row 1
    const get = (col: string): string | null => {
      const idx = headers.indexOf(col)
      if (idx === -1 || idx >= cells.length) return null
      const v = cells[idx].trim()
      return v === "" ? null : v
    }

    const name = get("name")
    if (!name) {
      errors.push(`row ${rowNo}: name is required`)
      continue
    }

    if (type === "customers" || type === "suppliers") {
      const iceRaw = get("ice")
      const ice = iceRaw && /^\d+$/.test(iceRaw) ? iceRaw : null
      valid.push({
        rowNo,
        values: [
          name,
          normalizeType(get("type")),
          get("phone"),
          get("email"),
          get("address"),
          ice,
          type,
        ],
      })
    } else {
      const buyPrice = Number(get("buy_price_ht"))
      const sellPrice = Number(get("sell_price"))
      const stockAlert = get("stock_alert") === null ? 0 : Number(get("stock_alert"))
      if (!Number.isFinite(buyPrice) || buyPrice < 0) {
        errors.push(`row ${rowNo}: invalid buy_price_ht for "${name}"`)
        continue
      }
      if (!Number.isFinite(sellPrice) || sellPrice < 0) {
        errors.push(`row ${rowNo}: invalid sell_price for "${name}"`)
        continue
      }
      if (!Number.isFinite(stockAlert) || stockAlert < 0) {
        errors.push(`row ${rowNo}: invalid stock_alert for "${name}"`)
        continue
      }
      let taxId: number | null = null
      let taxRate = 0
      const taxName = get("tax_name")
      if (taxName) {
        const tax = taxMap.get(taxName.toLowerCase())
        if (!tax) {
          errors.push(`row ${rowNo}: unknown tax name "${taxName}" (use e.g. "TVA 20%")`)
          continue
        }
        taxId = tax.id
        taxRate = tax.rate
      }
      const buyTtc = buyPrice * (1 + taxRate / 100)
      valid.push({ rowNo, values: [name, buyPrice, buyTtc, sellPrice, stockAlert, taxId] })
    }
  }

  return { valid, errors }
}

export async function importCsv(type: ImportType, csvText: string): Promise<ImportResult> {
  const cols = IMPORT_COLUMNS[type]
  const result: ImportResult = {
    success: false,
    created: 0,
    failed: 0,
    errors: [],
    columns: [...cols.required, ...cols.optional],
  }

  const rows = parseCsv(csvText)
  if (rows.length === 0) {
    result.errors.push("The file is empty.")
    return result
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase())
  const missing = cols.required.filter((c) => !headers.includes(c))
  if (missing.length > 0) {
    result.errors.push(`Missing required column(s): ${missing.join(", ")}`)
    return result
  }

  // Phase 1: validate every row (data only, no writes).
  const { valid, errors } = await validateRows(type, headers, rows.slice(1))
  result.errors = errors
  result.failed = errors.length

  // Phase 2: insert the valid rows atomically.
  if (valid.length > 0) {
    try {
      await withTransaction(async () => {
        for (const row of valid) {
          if (type === "customers" || type === "suppliers") {
            await query(
              `INSERT INTO ${type} (name, type, phone, email, address, ice, created_by)
               VALUES ($1, $2::partner_type, $3, $4, $5, $6, (SELECT id FROM appuser ORDER BY id LIMIT 1))`,
              row.values,
            )
          } else {
            await query(
              `INSERT INTO products (name, product_type, buy_price_ht, buy_price_ttc, pricing, percentage, sell_price, stock_alert, tax_id, created_by)
               VALUES ($1, 'simple', $2, $3, 'fixed', -1, $4, $5, $6, (SELECT id FROM appuser ORDER BY id LIMIT 1))`,
              row.values,
            )
          }
          result.created++
        }
      })
    } catch (error: any) {
      console.error("Import insert error:", error)
      result.errors.push(`Database error while inserting rows: ${error.message || "unknown"}`)
      result.created = 0
      result.failed += valid.length
    }
  }

  result.success = result.created > 0
  return result
}
