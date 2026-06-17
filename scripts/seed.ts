/**
 * Database Seeder — Stress-test volume dataset
 *
 * Wipes all rows in public schema and reseeds with a deterministic, large
 * dataset suitable for performance benchmarking and UI testing.
 *
 *   • ~15,000 rows total
 *   • 100 customers, 80 suppliers, 500 products, 30 workers, 60 tasks
 *   • 8 budgets, 200 expenses
 *   • 1,000+ sales/purchase documents with 5,000+ line items
 *   • 700+ payments
 *
 * Usage:
 *     node --experimental-strip-types scripts/seed.ts
 *     # or with tsx
 *     npx tsx scripts/seed.ts
 *
 * Environment:
 *     DATABASE_URL — connection string (also read from .env if present)
 */

import { readFileSync, existsSync } from "node:fs"
import { resolve } from "node:path"
import bcrypt from "bcryptjs"
import { Client } from "pg"

// =============================================================================
// 0. Environment
// =============================================================================
function loadDotenv() {
  const envPath = resolve(process.cwd(), ".env")
  if (!existsSync(envPath)) return
  const text = readFileSync(envPath, "utf8")
  for (const line of text.split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eq = trimmed.indexOf("=")
    if (eq < 0) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = value
  }
}
loadDotenv()

const DATABASE_URL = process.env.DATABASE_URL ?? process.env.POSTGRES_URL
if (!DATABASE_URL) {
  console.error("ERROR: DATABASE_URL is not set (and no .env file found).")
  process.exit(1)
}

// =============================================================================
// 1. Deterministic PRNG (mulberry32)
// =============================================================================
function mulberry32(seed: number) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20260101)

function pick<T>(arr: readonly T[] | undefined | null): T {
  if (!arr || arr.length === 0) {
    throw new Error("pick() called with empty array")
  }
  return arr[Math.floor(rand() * arr.length)]!
}
function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min
}
function randFloat(min: number, max: number, decimals = 2): number {
  return Number.parseFloat((rand() * (max - min) + min).toFixed(decimals))
}
function chance(p: number): boolean {
  return rand() < p
}
function dateAgo(days: number): Date {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(0, 0, 0, 0)
  return d
}
function dateAgoTs(days: number, hours = 9, minutes = 0): Date {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hours, minutes, 0, 0)
  return d
}

// =============================================================================
// 2. Progress / formatting
// =============================================================================
const RESET = "\x1b[0m"
const DIM = "\x1b[2m"
const BOLD = "\x1b[1m"
const GREEN = "\x1b[32m"
const YELLOW = "\x1b[33m"
const CYAN = "\x1b[36m"
const RED = "\x1b[31m"

function fmt(n: number): string {
  return n.toLocaleString("en-US")
}
function fmtDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}
let phaseStart = 0
function phase(label: string) {
  phaseStart = Date.now()
  console.log(`\n${BOLD}${CYAN}▶ ${label}${RESET}`)
}
function ok(msg: string) {
  console.log(`  ${GREEN}✓${RESET} ${msg} ${DIM}(${fmtDuration(Date.now() - phaseStart)})${RESET}`)
}
function warn(msg: string) {
  console.log(`  ${YELLOW}!${RESET} ${msg}`)
}
function fail(msg: string): never {
  console.error(`\n${RED}✗ ${msg}${RESET}`)
  process.exit(1)
}

// =============================================================================
// 3. Bulk insert helpers
// =============================================================================

/**
 * Insert a row, returning the new id. Uses RETURNING.
 * Caller controls the SQL and parameters.
 */
async function insertReturning<T extends Record<string, unknown>>(
  client: Client,
  sql: string,
  params: unknown[],
): Promise<number> {
  const res = await client.query<{ id: number }>(sql, params)
  return res.rows[0]!.id
}

/**
 * Bulk insert using unnest() arrays. Returns inserted ids in order.
 * `columns` is the column list; `rows` is a 2D array of values, one per row.
 * All columns must be scalar (no nullability, no jsonb).
 */
async function bulkInsert(
  client: Client,
  table: string,
  columns: string[],
  rows: unknown[][],
): Promise<number[]> {
  if (rows.length === 0) return []
  const placeholders = columns.map((_, i) => `$${i + 1}::${pgTypeFor(rows[0]![i])}`).join(", ")
  // Build a single unnest() call with N arrays
  const unnested = columns.map((c) => `unnest($${columns.indexOf(c) + 1}::${pgTypeFor(rows[0]![columns.indexOf(c)])}[]) AS ${c}`).join(", ")
  const sql = `
    INSERT INTO ${table} (${columns.join(", ")})
    SELECT ${unnested.split(", ").map((s) => s.split(" AS ")[0]).join(", ")}
    FROM (SELECT ${unnested}) AS _src
    RETURNING id
  `
  // Simpler: use a single VALUES-less SELECT with multiple unnest()
  const paramArrays = columns.map((c, i) => rows.map((r) => r[i]))
  const finalSql = `
    INSERT INTO ${table} (${columns.join(", ")})
    SELECT ${columns.join(", ")}
    FROM unnest(
      ${columns.map((_, i) => `$${i + 1}::${pgTypeFor(rows[0]![i])}[]`).join(",\n      ")}
    ) AS t(${columns.join(", ")})
    RETURNING id
  `
  void placeholders
  void sql
  const res = await client.query<{ id: number }>(finalSql, paramArrays)
  return res.rows.map((r) => r.id)
}

/** Map a JS value to a Postgres type hint for the unnest() call. */
function pgTypeFor(v: unknown): string {
  if (v === null || v === undefined) return "text"
  if (typeof v === "number") return Number.isInteger(v) ? "int" : "numeric"
  if (typeof v === "boolean") return "boolean"
  if (v instanceof Date) return "timestamptz"
  return "text"
}

/**
 * Bulk insert using a parameterized VALUES list. Slower than unnest() for
 * huge batches but clearer and handles nullables better. Returns ids.
 */
async function valuesInsert(
  client: Client,
  table: string,
  columns: string[],
  rows: unknown[][],
): Promise<number[]> {
  if (rows.length === 0) return []
  // Build placeholder groups: ($1, $2), ($3, $4), ...
  const valueGroups: string[] = []
  const params: unknown[] = []
  let p = 1
  for (const row of rows) {
    const placeholders = row.map(() => `$${p++}`).join(", ")
    valueGroups.push(`(${placeholders})`)
    params.push(...row)
  }
  const sql = `
    INSERT INTO ${table} (${columns.join(", ")})
    VALUES ${valueGroups.join(", ")}
    RETURNING id
  `
  const res = await client.query<{ id: number }>(sql, params)
  return res.rows.map((r) => r.id)
}

// =============================================================================
// 4. Data dictionaries (names, etc.)
// =============================================================================
const FIRST_NAMES = [
  "Mohamed", "Ahmed", "Youssef", "Hassan", "Karim", "Omar", "Ali", "Said",
  "Fatima", "Aicha", "Khadija", "Sara", "Nadia", "Laila", "Amina", "Salma",
  "Hicham", "Nabil", "Rachid", "Tarik", "Brahim", "Reda", "Walid", "Sofiane",
  "Mounir", "Latifa", "Hafsa", "Zineb", "Imane", "Asmae", "Ibtissam", "Hanane",
]
const LAST_NAMES = [
  "Alami", "Benjelloun", "El Idrissi", "Fassi", "Benkirane", "Tahiri", "Berrada",
  "Chraibi", "Daoudi", "El Fassi", "Hassani", "Kettani", "Lahlou", "Mernissi",
  "Naciri", "Ouazzani", "Skalli", "Tazi", "Zniber", "Alaoui", "Andaloussi",
  "Bakkali", "Bouzid", "Cherkaoui", "Douiri", "Essafi", "Filali", "Ghali",
]
const COMPANY_SUFFIXES = ["SARL", "SA", "S.A.R.L", "S.A", "SAS", "S.A.S"]
const COMPANY_PREFIXES = [
  "Atlas", "Rif", "Sahara", "Medina", "Casablanca", "Rabat", "Marrakech",
  "Tangier", "Fes", "Agadir", "Meknes", "Oujda", "Volubilia", "Pharaon",
  "Maghreb", "Saadian", "Andalus", "Barbary", "Almohades", "Marinid", "Zayane",
  "Zenata", "Hilalien", "Barghwata", "Hammadide", "Idrisside", "Rifian", "Souss",
  "Tafilalet", "Draa", "Loukkos", "Gharb", "Chaouia", "Doukala", "Abda", "Tadla",
  "Berber", "Amazigh", "Tuareg", "Hassania", "Zenaga", "Kabyle", "Chleuh", "Riffi",
  "Tafilalet", "Gourara", "Touat", "Mzab", "Mozabite", "Chenini", "Jerba",
  "Kairouan", "Tunis", "Sousse", "Sfax", "Bizerta", "Gabes", "Gafsa",
]
const COMPANY_INDUSTRIES = [
  "Construction", "Plomberie", "Electricité", "Quincaillerie", "Menuiserie",
  "Peinture", "Carrelage", "Sanitaire", "Chauffage", "Climatisation",
  "Outillage", "Métallerie", "Maçonnerie", "Toiture", "Isolation",
  "Jardinage", "Automobile", "Agroalimentaire", "Textile", "Cosmétique",
  "Pharmaceutique", "Import-Export", "Logistique", "BTP", "Services",
  "Immobilier", "Céramique", "Verre", "Bois", "Acier", "Aluminium",
  "PVC", "Plastique", "Ciment", "Béton", "Gravier", "Sable",
  "Peinture", "Vernis", "Colle", "Mastic", "Joint", "Adhésif",
]
const CITIES = [
  "Casablanca", "Rabat", "Marrakech", "Fes", "Tanger", "Agadir", "Meknes",
  "Oujda", "Kenitra", "Tetouan", "Safi", "El Jadida", "Beni Mellal",
  "Nador", "Taza", "Settat", "Mohammedia", "Khouribga", "Laayoune",
  "Kenitra", "Berrechid", "Temara", "Guelmim", "Inezgane", "Sidi Slimane",
]
const PRODUCT_NOUNS = [
  "Tube PVC", "Raccord", "Coude", "Té", "Manchon", "Bouchon", "Réduction",
  "Vanne", "Robinet", "Tuyau", "Flexible", "Joint", "Colle", "Mastic",
  "Bande", "Collier", "Support", "Patte", "Bride", "Boulon", "Écrou",
  "Rondelle", "Vis", "Clou", "Cheville", "Câble", "Gaine", "Conduit",
  "Prise", "Interrupteur", "Disjoncteur", "Ampoule", "Plafonnier", "Spot",
  "Projecteur", "Lampe", "Pile", "Batterie", "Chargeur", "Adaptateur",
  "Peinture", "Rouleau", "Pinceau", "Bac", "Spatule", "Cutter", "Scie",
  "Marteau", "Tournevis", "Clé", "Pince", "Étau", "Serrure", "Cadenas",
  "Poignée", "Charnière", "Paumelle", "Butoir", "Miroir", "Étagère",
  "Tablette", "Crochet", "Tringle", "Ridelle", "Roue", "Pneu",
]
const PRODUCT_ADJECTIVES = [
  "Standard", "Premium", "Pro", "Industriel", "Renforcé", "Léger",
  "Lourd", "Court", "Long", "Large", "Étroit", "Haut", "Bas", "Épais",
  "Fin", "Droit", "Courbe", "Flexible", "Rigide", "Souple", "Résistant",
  "Étanche", "Isolant", "Conducteur", "Anti-corrosion", "Galvanisé",
  "Inox", "Laiton", "Cuivre", "Aluminium", "PVC", "Acier", "Fonte",
  "Bois", "Verre", "Céramique", "Porcelaine", "ABS", "PEHD", "PPR",
]
const TASK_TITLES = [
  "Préparer commande client", "Réceptionner marchandises", "Inventaire mensuel",
  "Mise à jour des prix", "Relance client impayé", "Vérification stocks",
  "Formation nouveau vendeur", "Audit qualité", "Réparation fuite entrepôt",
  "Étiquetage nouveaux produits", "Nettoyage magasin", "Commande fournitures",
  "Maintenance véhicule", "Bilan hebdomadaire", "Réunion équipe",
  "Sauvegarde données", "Mise à jour catalogue", "Test nouveau logiciel",
  "Étude marché fournisseurs", "Planifier promotion", "Traiter les retours",
  "Contrôle qualité livraison", "Saisie factures fournisseurs", "Clôture comptable",
  "Préparation expédition", "Suivi des paiements", "Relance fournisseur retard",
  "Étalonnage balances", "Rangement réserve", "Mise à jour base clients",
  "Vérification extincteurs", "Installation nouveau poste", "Configuration imprimante",
  "Test connexion réseau", "Sauvegarde cloud", "Mise à jour antivirus",
  "Réception catalogue", "Tri courrier", "Classement archives",
  "Préparation salle réunion", "Gestion agenda direction", "Note de frais",
  "Validation bons de commande", "Mise à jour tarifs douane", "Étude concurrentielle",
  "Plan marketing trimestriel", "Préparation budget annuel", "Audit interne",
  "Contrôle conformité", "Vérification sécurité", "Plan de continuité",
  "Suivi indicateurs", "Rapport mensuel CA", "Analyse rentabilité",
  "Mise à jour procédures", "Sensibilisation équipe", "Tableau de bord",
  "Suivi litiges", "Planification congés", "Évaluation annuelle",
  "Onboarding nouveau", "Offboarding départ", "Mise à jour contrats",
]
const EXPENSE_CATEGORIES = [
  "Loyer", "Électricité", "Eau", "Internet", "Téléphone", "Carburant",
  "Maintenance", "Assurance", "Marketing", "Publicité", "Fournitures",
  "Équipement", "Formation", "Transport", "Hébergement", "Restauration",
  "Salaires", "Charges sociales", "Impôts", "Taxes", "Honoraires",
  "Services comptables", "Services juridiques", "Frais bancaires", "Frais postaux",
]
const PAYMENT_METHODS = ["cash", "card", "bank", "cheque", "lcn"] as const
const ROLES = ["ADMIN", "MANAGER", "SALES", "WAREHOUSE"] as const

function makeName(first: string, last: string): string {
  return `${first} ${last}`
}
function makeCompanyName(): string {
  return `${pick(COMPANY_PREFIXES)} ${pick(COMPANY_INDUSTRIES)} ${pick(COMPANY_SUFFIXES)}`
}
function makeEmail(name: string, domain = "example.ma"): string {
  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.|\.$/g, "")
  const suffix = randInt(1, 999)
  return `${slug}.${suffix}@${domain}`
}
function makeIce(): string {
  let s = ""
  for (let i = 0; i < 15; i++) s += randInt(0, 9)
  return s
}
function makePhone(): string {
  return `0${randInt(5, 7)}${randInt(10, 99)}${randInt(10, 99)}${randInt(10, 99)}${randInt(10, 99)}`
}

// =============================================================================
// 5. Main
// =============================================================================
async function main() {
  const startedAt = Date.now()
  const client = new Client({ connectionString: DATABASE_URL, connectionTimeoutMillis: 5000 })
  await client.connect()
  console.log(`${BOLD}${CYAN}ERP Database Seeder${RESET} ${DIM}(stress-test volume, deterministic seed=20260101)${RESET}`)
  console.log(`${DIM}Target: ${DATABASE_URL!.replace(/:[^:@]+@/, ":***@")}${RESET}`)

  try {
    // -------- Phase 0: Truncate -----------------------------------------------
    phase("Phase 0: Wipe existing data")
    await client.query("BEGIN")
    // Use RESTART IDENTITY to reset SERIAL/SEQUENCE values to 1
    await client.query(`
      TRUNCATE TABLE
        audit_logs, document_relationships, document_templates,
        notification, notification_preference, scheduled_notifications, settings,
        customer_payments, supplier_payments,
        customer_product_prices,
        sales_return_items, sales_returns,
        purchase_return_items, purchase_returns,
        sales_invoice_items, sales_invoices,
        sales_delivery_note_items, sales_delivery_notes,
        purchase_invoice_items, purchase_invoices,
        purchase_delivery_note_items, purchase_delivery_notes,
        purchase_order_items, purchase_orders,
        quote_items, quotes,
        expenses, tasks, budgets, workers,
        stock_movements, stock, product_components, products, categories,
        warehouses, suppliers, customers, tax, appuser
      RESTART IDENTITY CASCADE
    `)
    ok("Truncated all tables, reset sequences")

    // -------- Phase 1: Users --------------------------------------------------
    phase("Phase 1: Users (appuser)")
    const passwordHash = await bcrypt.hash("admin123", 12)
    const userRows: unknown[][] = []
    userRows.push(["Admin", "User", "admin", "admin@erp.local", passwordHash, "ADMIN", true])
    for (let i = 0; i < 4; i++) {
      const first = pick(FIRST_NAMES)
      const last = pick(LAST_NAMES)
      userRows.push([
        first, last,
        `${first.toLowerCase()}.${last.toLowerCase()}`,
        `${first.toLowerCase()}.${last.toLowerCase()}${i}@erp.local`,
        passwordHash,
        ROLES[(i + 1) % ROLES.length]!,
        true,
      ])
    }
    const userIds = await valuesInsert(client, "appuser",
      ["first_name", "last_name", "username", "email", "password", "role", "is_active"],
      userRows)
    ok(`Inserted ${userIds.length} users (password = "admin123")`)

    // -------- Phase 2: Taxes --------------------------------------------------
    phase("Phase 2: Tax rates")
    const taxRows: unknown[][] = [
      ["TVA 20%", 20.00, userIds[0]!],
      ["TVA 14%", 14.00, userIds[0]!],
      ["TVA 10%", 10.00, userIds[0]!],
      ["TVA 7%", 7.00, userIds[0]!],
      ["Exonéré (0%)", 0.00, userIds[0]!],
    ]
    const taxIds = await valuesInsert(client, "tax", ["name", "rate", "created_by"], taxRows)
    ok(`Inserted ${taxIds.length} tax brackets`)

    // -------- Phase 3: Categories ---------------------------------------------
    phase("Phase 3: Categories")
    const catNames = [
      "Tubes PVC", "Raccords", "Vannes", "Quincaillerie", "Matériaux de construction",
      "Outillage", "Électricité", "Plomberie", "Peinture", "Fixations",
    ]
    const catRows = catNames.map((n) => [n, userIds[0]!])
    const catIds = await valuesInsert(client, "categories", ["name", "created_by"], catRows)
    ok(`Inserted ${catIds.length} categories`)

    // -------- Phase 4: Warehouses ---------------------------------------------
    phase("Phase 4: Warehouses")
    const whRows: unknown[][] = [
      ["Entrepôt Principal (Casa)", "Casablanca, Zone Industrielle Sidi Maârouf", userIds[0]!],
      ["Dépôt Secondaire (Rabat)", "Rabat, Route de Kénitra KM 12", userIds[0]!],
      ["Magasin Central", "Centre Ville, Rue Mohamed V", userIds[0]!],
      ["Entrepôt Tanger", "Tanger, Zone Franche", userIds[0]!],
      ["Entrepôt Marrakech", "Marrakech, Route de Casablanca", userIds[0]!],
    ]
    const whIds = await valuesInsert(client, "warehouses",
      ["name", "location", "created_by"], whRows)
    ok(`Inserted ${whIds.length} warehouses`)

    // -------- Phase 5: Customers ----------------------------------------------
    phase("Phase 5: Customers (100)")
    const customerRows: unknown[][] = []
    const usedCustomerNames = new Set<string>()
    let customerAttempts = 0
    while (customerRows.length < 100 && customerAttempts < 2000) {
      customerAttempts++
      const isPerson = customerRows.length >= 60 // 40 enterprises + 60 individuals
      let name: string
      if (isPerson) {
        name = makeName(pick(FIRST_NAMES), pick(LAST_NAMES))
      } else {
        name = makeCompanyName()
      }
      if (usedCustomerNames.has(name)) continue
      usedCustomerNames.add(name)
      customerRows.push([
        name,
        isPerson ? "person" : "enterprise",
        randFloat(-5000, 8000, 2),
        isPerson ? null : makeIce(),
        makePhone(),
        makeEmail(name),
        `${pick(CITIES)}, ${pick(["Hay Riad", "Maârif", "Agdal", "Gueliz", "Souissi", "Hassan", "Médina"])}`,
        userIds[0]!,
      ])
    }
    const customerIds = await valuesInsert(client, "customers",
      ["name", "type", "balance", "ice", "phone", "email", "address", "created_by"],
      customerRows)
    ok(`Inserted ${customerIds.length} customers`)

    // -------- Phase 6: Suppliers ----------------------------------------------
    phase("Phase 6: Suppliers (80)")
    const supplierRows: unknown[][] = []
    const usedSupplierNames = new Set<string>()
    let supplierAttempts = 0
    while (supplierRows.length < 80 && supplierAttempts < 2000) {
      supplierAttempts++
      const name = makeCompanyName()
      if (usedSupplierNames.has(name)) continue
      usedSupplierNames.add(name)
      supplierRows.push([
        name,
        "enterprise",
        randFloat(-3000, 5000, 2),
        makeIce(),
        makePhone(),
        makeEmail(name),
        `${pick(CITIES)}, Zone Industrielle`,
        userIds[0]!,
      ])
    }
    const supplierIds = await valuesInsert(client, "suppliers",
      ["name", "type", "balance", "ice", "phone", "email", "address", "created_by"],
      supplierRows)
    ok(`Inserted ${supplierIds.length} suppliers`)

    // -------- Phase 7: Products -----------------------------------------------
    phase("Phase 7: Products (500 = 450 simple + 40 composed + 10 service)")
    const productRows: unknown[][] = []
    const composedCandidates: number[] = [] // indices into productRows for products that will be composed
    const simpleCandidates: number[] = []  // for kit component references

    // 450 simple
    for (let i = 0; i < 450; i++) {
      const noun = pick(PRODUCT_NOUNS)
      const adj = pick(PRODUCT_ADJECTIVES)
      const size = pick(["DN 20", "DN 25", "DN 32", "DN 40", "DN 50", "DN 63", "DN 75", "DN 100", "1/2\"", "3/4\"", "1\"", "1.5\"", "2\"", "4mm", "6mm", "8mm", "10mm"])
      const tax = chance(0.85) ? pick(taxIds.slice(0, 4)) : null // 85% taxed
      const buyHt = randFloat(5, 2000, 2)
      const marginPct = randFloat(15, 80, 2)
      const sellPrice = Number.parseFloat((buyHt * (1 + marginPct / 100)).toFixed(2))
      productRows.push([
        pick(catIds),
        `${adj} ${noun} ${size} #${i + 1}`,
        "simple",
        buyHt,
        tax,
        0, // tax_rate — populated by trigger
        "fixed",
        -1,
        sellPrice,
        randFloat(0, 50, 2),
        randFloat(0, 500, 2),
        userIds[0]!,
      ])
      simpleCandidates.push(productRows.length - 1)
    }
    // 40 composed
    for (let i = 0; i < 40; i++) {
      const noun = pick(PRODUCT_NOUNS)
      const adj = pick(PRODUCT_ADJECTIVES)
      const tax = chance(0.85) ? pick(taxIds.slice(0, 4)) : null
      const buyHt = randFloat(200, 5000, 2)
      const sellPrice = Number.parseFloat((buyHt * 1.3).toFixed(2))
      productRows.push([
        pick(catIds),
        `Kit ${adj} ${noun} #${i + 1}`,
        "composed",
        buyHt,
        tax,
        0,
        "fixed",
        -1,
        sellPrice,
        0,
        randFloat(0, 200, 2),
        userIds[0]!,
      ])
      composedCandidates.push(productRows.length - 1)
    }
    // 10 service
    for (let i = 0; i < 10; i++) {
      const noun = pick(["Installation", "Maintenance", "Réparation", "Pose", "Diagnostic", "Conseil", "Audit", "Formation", "Étude", "Nettoyage"])
      const object = pick(PRODUCT_NOUNS)
      const tax = pick(taxIds.slice(0, 3))
      const buyHt = randFloat(100, 1000, 2)
      const sellPrice = Number.parseFloat((buyHt * 1.5).toFixed(2))
      productRows.push([
        pick(catIds),
        `Service ${noun} ${object} #${i + 1}`,
        "service",
        buyHt,
        tax,
        0,
        "fixed",
        -1,
        sellPrice,
        0,
        0,
        userIds[0]!,
      ])
    }
    // Bulk insert all 500
    const productIds = await valuesInsert(client, "products",
      ["category_id", "name", "product_type", "buy_price_ht", "tax_id", "tax_rate",
       "pricing", "percentage", "sell_price", "stock_alert", "installation_cost", "created_by"],
      productRows)
    ok(`Inserted ${productIds.length} products`)

    // Split product IDs by type for downstream use
    const simpleOnlyProductIds = simpleCandidates.map((i) => productIds[i]!)
    const composedProductIds = composedCandidates.map((i) => productIds[i]!)

    // product_components for the 40 composed products: each kit = 2..5 simple components
    const compRows: unknown[][] = []
    for (const idx of composedCandidates) {
      const kitId = productIds[idx]!
      const componentCount = randInt(2, 5)
      const used = new Set<number>()
      for (let j = 0; j < componentCount; j++) {
        let compIdx = pick(simpleCandidates)
        let attempts = 0
        while (used.has(compIdx) && attempts < 10) {
          compIdx = pick(simpleCandidates)
          attempts++
        }
        if (used.has(compIdx)) continue
        used.add(compIdx)
        compRows.push([kitId, productIds[compIdx]!, randInt(1, 5)])
      }
    }
    await valuesInsert(client, "product_components",
      ["kit_product_id", "component_product_id", "quantity"], compRows)
    ok(`Linked ${compRows.length} kit components`)

    // -------- Phase 8: Stock -------------------------------------------------
    phase("Phase 8: Stock + stock_movements")
    // The product INSERT trigger (manage_product_stock_lifecycle) auto-creates
    // a row in `stock` with qty=0 for every non-service product in every
    // warehouse. Top up the values.
    for (const pId of simpleOnlyProductIds) {
      for (const wId of whIds) {
        await client.query(
          `UPDATE stock SET qty = $1 WHERE product_id = $2 AND warehouse_id = $3`,
          [randInt(100, 1000), pId, wId],
        )
      }
    }
    // Add a batch of historical stock_movements
    const movRows: unknown[][] = []
    for (let i = 0; i < 1500; i++) {
      const pId = pick(simpleOnlyProductIds)
      const wId = pick(whIds)
      const qty = randInt(1, 50)
      const isIn = chance(0.6)
      movRows.push([
        wId, pId, qty,
        isIn ? "in" : "out",
        isIn ? "purchase" : (chance(0.5) ? "sale" : "manual"),
        null,
        dateAgoTs(randInt(1, 365), randInt(8, 18), randInt(0, 59)),
      ])
    }
    await valuesInsert(client, "stock_movements",
      ["warehouse_id", "product_id", "qty", "type", "source", "reference_id", "created_at"],
      movRows)
    ok(`Topped up stock + inserted ${movRows.length} historical movements`)

    // -------- Phase 9: Workers, budgets, expenses, tasks ---------------------
    phase("Phase 9: Workers / Budgets / Expenses / Tasks")
    const workerRows: unknown[][] = []
    for (let i = 0; i < 30; i++) {
      const first = pick(FIRST_NAMES)
      const last = pick(LAST_NAMES)
      workerRows.push([
        first, last,
        makeEmail(`${first}${last}`, "company.ma"),
        makePhone(),
        pick(["Manager", "Salesperson", "Accountant", "Warehouse", "Technician", "Driver", "Admin", "HR"]),
        randFloat(3000, 18000, 2),
        "active",
        dateAgo(randInt(30, 3000)),
        userIds[0]!,
        userIds[0]!,
      ])
    }
    const workerIds = await valuesInsert(client, "workers",
      ["first_name", "last_name", "email", "phone", "role", "salary", "status", "hire_date", "created_by", "updated_by"],
      workerRows)
    ok(`Inserted ${workerIds.length} workers`)

    const budgetRows: unknown[][] = []
    for (let i = 0; i < 8; i++) {
      const total = randFloat(50000, 500000, 2)
      budgetRows.push([
        `Budget ${pick(EXPENSE_CATEGORIES)} ${2024 + randInt(0, 2)}`,
        2024 + randInt(0, 2),
        total,
        Number.parseFloat((total * randFloat(0.1, 0.9)).toFixed(2)),
        userIds[0]!,
      ])
    }
    const budgetIds = await valuesInsert(client, "budgets",
      ["name", "year", "total_amount", "spent_amount", "created_by"], budgetRows)
    ok(`Inserted ${budgetIds.length} budgets`)

    const expenseRows: unknown[][] = []
    for (let i = 0; i < 200; i++) {
      expenseRows.push([
        pick(budgetIds),
        chance(0.4) ? "monthly" : "one-time",
        randFloat(100, 10000, 2),
        dateAgo(randInt(1, 730)),
        `${pick(EXPENSE_CATEGORIES)} - ${pick(["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"])} ${randInt(2024, 2026)}`,
        pick([...PAYMENT_METHODS]),
        `REF-${randInt(100000, 999999)}`,
        userIds[0]!,
        userIds[0]!,
      ])
    }
    await valuesInsert(client, "expenses",
      ["budget_id", "type", "amount", "date", "description", "payment_method", "reference_number", "created_by", "updated_by"],
      expenseRows)
    ok(`Inserted ${expenseRows.length} expenses`)

    const taskRows: unknown[][] = []
    for (let i = 0; i < 60; i++) {
      taskRows.push([
        pick(TASK_TITLES),
        `Description détaillée pour la tâche #${i + 1}.`,
        pick(["todo", "in_progress", "review", "done"]),
        pick(["low", "medium", "high", "urgent"]),
        i,
        pick(workerIds),
        userIds[0]!,
        dateAgo(randInt(-15, 60)),
      ])
    }
    await valuesInsert(client, "tasks",
      ["title", "description", "status", "priority", "position_index", "worker_id", "created_by", "due_date"],
      taskRows)
    ok(`Inserted ${taskRows.length} tasks`)

    // -------- Phase 10: Customer-specific pricing ----------------------------
    phase("Phase 10: Customer-specific pricing")
    const cppRows: unknown[][] = []
    for (let i = 0; i < 300; i++) {
      const cId = pick(customerIds)
      const pId = pick(simpleOnlyProductIds)
      const baseProduct = productRows[productIds.indexOf(pId)]!
      const basePrice = baseProduct[8] as number // sell_price
      cppRows.push([cId, pId, Number.parseFloat((basePrice * randFloat(0.85, 0.95)).toFixed(2))])
    }
    // Deduplicate on (customer_id, product_id) - schema has UNIQUE constraint
    const seen = new Set<string>()
    const dedupCpp = cppRows.filter((r) => {
      const k = `${r[0]}_${r[1]}`
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
    await valuesInsert(client, "customer_product_prices",
      ["customer_id", "product_id", "price"], dedupCpp)
    ok(`Inserted ${dedupCpp.length} customer-specific prices`)

    // -------- Phase 11: Sales quotes -----------------------------------------
    phase("Phase 11: Sales quotes (200)")
    const quoteIds = await seedSalesQuotes(client, { customerIds, taxIds, productIds, simpleOnlyProductIds, userIds, count: 200 })
    ok(`Inserted ${quoteIds.length} quotes with ~${quoteIds.length * 4} items`)

    // -------- Phase 12: Sales delivery notes ---------------------------------
    phase("Phase 12: Sales delivery notes (200)")
    const salesDnIds = await seedSalesDeliveryNotes(client, { customerIds, taxIds, productIds, simpleOnlyProductIds, userIds, whIds, count: 200 })
    ok(`Inserted ${salesDnIds.length} sales delivery notes`)

    // -------- Phase 13: Sales invoices ----------------------------------------
    phase("Phase 13: Sales invoices (200)")
    const salesInvIds = await seedSalesInvoices(client, { customerIds, taxIds, productIds, simpleOnlyProductIds, userIds, whIds, count: 200 })
    ok(`Inserted ${salesInvIds.length} sales invoices`)

    // -------- Phase 14: Sales returns ----------------------------------------
    phase("Phase 14: Sales returns (50)")
    const salesRetIds = await seedSalesReturns(client, { customerIds, taxIds, productIds, simpleOnlyProductIds, userIds, whIds, count: 50 })
    ok(`Inserted ${salesRetIds.length} sales returns`)

    // -------- Phase 15: Purchase orders --------------------------------------
    phase("Phase 15: Purchase orders (150)")
    const poIds = await seedPurchaseOrders(client, { supplierIds, productIds, simpleOnlyProductIds, userIds, count: 150 })
    ok(`Inserted ${poIds.length} purchase orders`)

    // -------- Phase 16: Purchase delivery notes ------------------------------
    phase("Phase 16: Purchase delivery notes (150)")
    const purchaseDnIds = await seedPurchaseDeliveryNotes(client, { supplierIds, productIds, simpleOnlyProductIds, userIds, whIds, count: 150 })
    ok(`Inserted ${purchaseDnIds.length} purchase delivery notes`)

    // -------- Phase 17: Purchase invoices ------------------------------------
    phase("Phase 17: Purchase invoices (150)")
    const purchaseInvIds = await seedPurchaseInvoices(client, { supplierIds, productIds, simpleOnlyProductIds, userIds, whIds, count: 150 })
    ok(`Inserted ${purchaseInvIds.length} purchase invoices`)

    // -------- Phase 18: Purchase returns -------------------------------------
    phase("Phase 18: Purchase returns (30)")
    const purchaseRetIds = await seedPurchaseReturns(client, { supplierIds, taxIds, productIds, simpleOnlyProductIds, userIds, whIds, count: 30 })
    ok(`Inserted ${purchaseRetIds.length} purchase returns`)

    // -------- Phase 19: Customer payments ------------------------------------
    phase("Phase 19: Customer payments (400)")
    const custPayCount = await seedCustomerPayments(client, { salesInvIds, userIds, count: 400 })
    ok(`Inserted ${custPayCount} customer payments`)

    // -------- Phase 20: Supplier payments ------------------------------------
    phase("Phase 20: Supplier payments (300)")
    const suppPayCount = await seedSupplierPayments(client, { purchaseInvIds, userIds, count: 300 })
    ok(`Inserted ${suppPayCount} supplier payments`)

    // -------- Phase 21: Document relationships ------------------------------
    phase("Phase 21: Document relationships (chains)")
    const relCount = await seedDocumentRelationships(client, {
      quoteIds, salesDnIds, salesInvIds, poIds, purchaseDnIds, purchaseInvIds,
    })
    ok(`Inserted ${relCount} document relationships`)

    // -------- Phase 22: Notifications & settings -----------------------------
    phase("Phase 22: Notifications & settings")
    await seedNotificationsAndSettings(client, { userIds })
    ok("Inserted notifications and user settings")

    // -------- Phase 23: Audit logs (synthetic) -------------------------------
    phase("Phase 23: Audit logs (synthetic)")
    await seedAuditLogs(client, { userIds })
    ok("Inserted audit log samples")

    await client.query("COMMIT")
    ok("Transaction committed")

    // -------- Summary --------------------------------------------------------
    const totalDuration = Date.now() - startedAt
    await printSummary(client, totalDuration)
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {})
    fail(e instanceof Error ? e.message : String(e))
  } finally {
    await client.end()
  }
}

// =============================================================================
// Document seeding helpers
// =============================================================================

type DocCtx = {
  customerIds: number[]
  taxIds: number[]
  productIds: number[]
  simpleOnlyProductIds: number[]
  userIds: number[]
}

type SalesCtx = DocCtx & { whIds: number[]; count: number }
type PurchaseCtx = {
  productIds: number[]
  simpleOnlyProductIds: number[]
  supplierIds: number[]
  whIds?: number[]
  taxIds?: number[]
  userIds: number[]
  count: number
}

function pickLineSet(productIds: number[], count: number): number[] {
  const used = new Set<number>()
  const out: number[] = []
  let attempts = 0
  while (out.length < count && attempts < count * 4) {
    const p = pick(productIds)
    if (!used.has(p)) {
      used.add(p)
      out.push(p)
    }
    attempts++
  }
  return out
}

async function seedSalesQuotes(client: Client, ctx: DocCtx & { count: number }): Promise<number[]> {
  const quoteRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    quoteRows.push([
      pick(ctx.customerIds),
      dateAgo(randInt(1, 365)),
      randInt(15, 90),
      chance(0.2) ? "Notes: voir conditions générales" : null,
      0, // total_ht - updated below
      pick(ctx.taxIds.slice(0, 4)),
      0, // total_tva
      0, // total_ttc
      pick(["draft", "draft", "accepted", "rejected"]),
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  const quoteIds = await valuesInsert(client, "quotes",
    ["customer_id", "date", "validity_days", "notes", "total_ht", "tva", "total_tva", "total_ttc", "status", "created_by", "updated_by"],
    quoteRows)

  // Items
  const itemRows: unknown[][] = []
  for (let qId of quoteIds) {
    const lineCount = randInt(2, 8)
    const lines = pickLineSet(ctx.simpleOnlyProductIds, lineCount)
    for (let i = 0; i < lines.length; i++) {
      const pId = lines[i]!
      const sellPrice = (await client.query<{ sell_price: number }>(`SELECT sell_price FROM products WHERE id = $1`, [pId])).rows[0]!.sell_price
      const qty = randFloat(1, 20, 3)
      const total = Number.parseFloat((qty * sellPrice).toFixed(2))
      itemRows.push([qId, pId, qty, sellPrice, total, i + 1])
    }
  }
  await valuesInsert(client, "quote_items",
    ["quote_id", "product_id", "qty", "price", "total", "order_no"], itemRows)
  return quoteIds
}

async function seedSalesDeliveryNotes(client: Client, ctx: SalesCtx): Promise<number[]> {
  const dnRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    dnRows.push([
      pick(ctx.customerIds),
      pick(ctx.whIds),
      dateAgo(randInt(1, 365)),
      0, 0, 0,
      chance(0.3) ? "Livraison urgente" : null,
      pick(["draft", "validated", "validated", "validated"]),
      chance(0.7),
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  const dnIds = await valuesInsert(client, "sales_delivery_notes",
    ["customer_id", "warehouse_id", "date", "total_ht", "tva", "total_ttc", "notes", "status", "invoiced", "created_by", "updated_by"],
    dnRows)

  const itemRows: unknown[][] = []
  for (let dnId of dnIds) {
    const lines = pickLineSet(ctx.simpleOnlyProductIds, randInt(1, 6))
    for (let i = 0; i < lines.length; i++) {
      const pId = lines[i]!
      const sellPrice = (await client.query<{ sell_price: number }>(`SELECT sell_price FROM products WHERE id = $1`, [pId])).rows[0]!.sell_price
      const qty = randFloat(1, 30, 3)
      const total = Number.parseFloat((qty * sellPrice).toFixed(2))
      itemRows.push([dnId, pId, qty, sellPrice, total, i + 1])
    }
  }
  await valuesInsert(client, "sales_delivery_note_items",
    ["delivery_note_id", "product_id", "qty", "price", "total", "order_no"], itemRows)
  return dnIds
}

async function seedSalesInvoices(client: Client, ctx: SalesCtx): Promise<number[]> {
  const invRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    const date = dateAgo(randInt(1, 365))
    const due = dateAgo(randInt(-60, 60))
    invRows.push([
      pick(ctx.whIds),
      pick(ctx.customerIds),
      date,
      due,
      chance(0.15) ? "Échéance 30j" : null,
      0, 0, 0, 0,
      "unpaid", // status - payment trigger may update
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  const invIds = await valuesInsert(client, "sales_invoices",
    ["warehouse_id", "customer_id", "date", "due_date", "notes", "total_ht", "total_tva", "total_ttc", "amount_paid", "status", "created_by", "updated_by"],
    invRows)

  const itemRows: unknown[][] = []
  for (let invId of invIds) {
    const lines = pickLineSet(ctx.simpleOnlyProductIds, randInt(1, 8))
    for (let i = 0; i < lines.length; i++) {
      const pId = lines[i]!
      const sellPrice = (await client.query<{ sell_price: number }>(`SELECT sell_price FROM products WHERE id = $1`, [pId])).rows[0]!.sell_price
      const qty = randFloat(1, 30, 3)
      const total = Number.parseFloat((qty * sellPrice).toFixed(2))
      itemRows.push([invId, pId, qty, sellPrice, total, i + 1])
    }
  }
  await valuesInsert(client, "sales_invoice_items",
    ["invoice_id", "product_id", "qty", "price", "total", "order_no"], itemRows)
  return invIds
}

async function seedSalesReturns(client: Client, ctx: SalesCtx): Promise<number[]> {
  const retRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    retRows.push([
      dateAgoTs(randInt(1, 365), randInt(8, 18), randInt(0, 59)),
      pick(ctx.customerIds),
      pick(ctx.whIds),
      chance(0.5) ? "Produit défectueux" : (chance(0.5) ? "Erreur de référence" : "Changement d'avis"),
      pick(["draft", "validated", "validated", "validated"]),
      0, 0, 0,
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  const retIds = await valuesInsert(client, "sales_returns",
    ["return_date", "customer_id", "warehouse_id", "reason", "status", "total_ht", "total_tva", "total_ttc", "created_by", "updated_by"],
    retRows)

  const itemRows: unknown[][] = []
  for (let retId of retIds) {
    const lines = pickLineSet(ctx.simpleOnlyProductIds, randInt(1, 4))
    for (let i = 0; i < lines.length; i++) {
      const pId = lines[i]!
      const sellPrice = (await client.query<{ sell_price: number }>(`SELECT sell_price FROM products WHERE id = $1`, [pId])).rows[0]!.sell_price
      const qty = randFloat(1, 5, 3)
      const total = Number.parseFloat((qty * sellPrice).toFixed(2))
      itemRows.push([retId, pId, qty, sellPrice, total, i + 1])
    }
  }
  await valuesInsert(client, "sales_return_items",
    ["return_id", "product_id", "qty", "price", "total", "order_no"], itemRows)
  return retIds
}

async function seedPurchaseOrders(client: Client, ctx: PurchaseCtx): Promise<number[]> {
  const poRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    poRows.push([
      pick(ctx.supplierIds),
      `PO-${randInt(10000, 99999)}-${i}`,
      dateAgo(randInt(1, 365)),
      randInt(15, 90),
      chance(0.15) ? "Notes confidentielles" : null,
      0, 0,
      pick(["draft", "confirmed", "received", "cancelled"]),
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  const poIds = await valuesInsert(client, "purchase_orders",
    ["supplier_id", "order_id", "date", "validity_days", "notes", "total_ht", "total_ttc", "status", "created_by", "updated_by"],
    poRows)

  const itemRows: unknown[][] = []
  for (let poId of poIds) {
    const lines = pickLineSet(ctx.simpleOnlyProductIds, randInt(1, 8))
    for (let i = 0; i < lines.length; i++) {
      const pId = lines[i]!
      const buyPrice = (await client.query<{ buy_price_ht: number }>(`SELECT buy_price_ht FROM products WHERE id = $1`, [pId])).rows[0]!.buy_price_ht
      const qty = randFloat(10, 200, 3)
      itemRows.push([poId, pId, qty, buyPrice, i + 1])
    }
  }
  await valuesInsert(client, "purchase_order_items",
    ["order_id", "product_id", "qty", "price", "order_no"], itemRows)
  return poIds
}

async function seedPurchaseDeliveryNotes(client: Client, ctx: PurchaseCtx): Promise<number[]> {
  const dnRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    dnRows.push([
      pick(ctx.supplierIds),
      pick(ctx.whIds),
      `BL-${randInt(10000, 99999)}-${i}`,
      dateAgo(randInt(1, 365)),
      0, 0,
      chance(0.2) ? "Réception partielle" : null,
      pick(["pending", "received", "received", "received"]),
      chance(0.7),
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  const dnIds = await valuesInsert(client, "purchase_delivery_notes",
    ["supplier_id", "warehouse_id", "delivery_note_id", "date", "total_ht", "total_ttc", "notes", "status", "invoiced", "created_by", "updated_by"],
    dnRows)

  const itemRows: unknown[][] = []
  for (let dnId of dnIds) {
    const lines = pickLineSet(ctx.simpleOnlyProductIds, randInt(1, 8))
    for (let i = 0; i < lines.length; i++) {
      const pId = lines[i]!
      const buyPrice = (await client.query<{ buy_price_ht: number }>(`SELECT buy_price_ht FROM products WHERE id = $1`, [pId])).rows[0]!.buy_price_ht
      const qty = randFloat(10, 200, 3)
      const total = Number.parseFloat((qty * buyPrice).toFixed(2))
      itemRows.push([dnId, pId, qty, buyPrice, total, i + 1])
    }
  }
  await valuesInsert(client, "purchase_delivery_note_items",
    ["delivery_note_id", "product_id", "qty", "price", "total", "order_no"], itemRows)
  return dnIds
}

async function seedPurchaseInvoices(client: Client, ctx: PurchaseCtx): Promise<number[]> {
  const invRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    const date = dateAgo(randInt(1, 365))
    const due = dateAgo(randInt(-60, 60))
    invRows.push([
      pick(ctx.whIds),
      pick(ctx.supplierIds),
      `PINV-${randInt(10000, 99999)}-${i}`,
      date,
      due,
      0, 0, 0,
      "unpaid",
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  const invIds = await valuesInsert(client, "purchase_invoices",
    ["warehouse_id", "supplier_id", "invoice_id", "date", "due_date", "total_ht", "total_ttc", "amount_paid", "status", "created_by", "updated_by"],
    invRows)

  const itemRows: unknown[][] = []
  for (let invId of invIds) {
    const lines = pickLineSet(ctx.simpleOnlyProductIds, randInt(1, 10))
    for (let i = 0; i < lines.length; i++) {
      const pId = lines[i]!
      const buyPrice = (await client.query<{ buy_price_ht: number }>(`SELECT buy_price_ht FROM products WHERE id = $1`, [pId])).rows[0]!.buy_price_ht
      const qty = randFloat(10, 200, 3)
      const total = Number.parseFloat((qty * buyPrice).toFixed(2))
      itemRows.push([invId, pId, qty, buyPrice, total, i + 1])
    }
  }
  await valuesInsert(client, "purchase_invoice_items",
    ["invoice_id", "product_id", "qty", "price", "total", "order_no"], itemRows)
  return invIds
}

async function seedPurchaseReturns(client: Client, ctx: PurchaseCtx): Promise<number[]> {
  const retRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    retRows.push([
      `PRET-${randInt(10000, 99999)}-${i}`,
      dateAgoTs(randInt(1, 365), randInt(8, 18), randInt(0, 59)),
      pick(ctx.supplierIds),
      pick(ctx.whIds),
      pick(["draft", "validated", "validated"]),
      chance(0.5) ? "Non-conforme" : (chance(0.5) ? "Excédent" : "Erreur de quantité"),
      0, 0, 0,
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  const retIds = await valuesInsert(client, "purchase_returns",
    ["return_id", "return_date", "supplier_id", "warehouse_id", "status", "reason", "total_ht", "total_tva", "total_ttc", "created_by", "updated_by"],
    retRows)

  const itemRows: unknown[][] = []
  for (let retId of retIds) {
    const lines = pickLineSet(ctx.simpleOnlyProductIds, randInt(1, 4))
    for (let i = 0; i < lines.length; i++) {
      const pId = lines[i]!
      const buyPrice = (await client.query<{ buy_price_ht: number }>(`SELECT buy_price_ht FROM products WHERE id = $1`, [pId])).rows[0]!.buy_price_ht
      const qty = randFloat(1, 20, 3)
      const total = Number.parseFloat((qty * buyPrice).toFixed(2))
      itemRows.push([retId, pId, qty, buyPrice, total, i + 1])
    }
  }
  await valuesInsert(client, "purchase_return_items",
    ["return_id", "product_id", "qty", "price", "total", "order_no"], itemRows)
  return retIds
}

async function seedCustomerPayments(client: Client, ctx: { salesInvIds: number[]; userIds: number[]; count: number }): Promise<number> {
  // First fetch the total_ttc of each invoice so we can pay in 1-3 installments
  const ttcByInvoice = new Map<number, number>()
  const invRows = await client.query<{ id: number; total_ttc: number }>(
    `SELECT id, total_ttc FROM sales_invoices WHERE id = ANY($1::int[])`,
    [ctx.salesInvIds],
  )
  for (const r of invRows.rows) ttcByInvoice.set(r.id, Number(r.total_ttc))

  const payRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    const invId = pick(ctx.salesInvIds)
    const ttc = ttcByInvoice.get(invId) ?? 1000
    const method = pick([...PAYMENT_METHODS])
    const chequeDate = method === "cheque" || method === "lcn" ? dateAgo(randInt(0, 60)) : null
    const claimingDate = method === "cheque" || method === "lcn" ? dateAgo(randInt(-30, 30)) : null
    const chequeStatus = method === "cheque" || method === "lcn" ? pick(["unclaimed", "claimed", "cancelled"]) : "unclaimed"
    payRows.push([
      invId,
      randFloat(50, Math.min(ttc, 5000), 2),
      method,
      chance(0.2) ? `Paiement partiel ${i}` : null,
      chequeDate,
      claimingDate,
      chequeStatus,
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  await valuesInsert(client, "customer_payments",
    ["invoice_id", "amount", "method", "notes", "cheque_date", "claiming_date", "cheque_status", "created_by", "updated_by"],
    payRows)
  return payRows.length
}

async function seedSupplierPayments(client: Client, ctx: { purchaseInvIds: number[]; userIds: number[]; count: number }): Promise<number> {
  const ttcByInvoice = new Map<number, number>()
  const invRows = await client.query<{ id: number; total_ttc: number }>(
    `SELECT id, total_ttc FROM purchase_invoices WHERE id = ANY($1::int[])`,
    [ctx.purchaseInvIds],
  )
  for (const r of invRows.rows) ttcByInvoice.set(r.id, Number(r.total_ttc))

  const payRows: unknown[][] = []
  for (let i = 0; i < ctx.count; i++) {
    const invId = pick(ctx.purchaseInvIds)
    const ttc = ttcByInvoice.get(invId) ?? 1000
    const method = pick([...PAYMENT_METHODS])
    const chequeDate = method === "cheque" || method === "lcn" ? dateAgo(randInt(0, 60)) : null
    const claimingDate = method === "cheque" || method === "lcn" ? dateAgo(randInt(-30, 30)) : null
    const chequeStatus = method === "cheque" || method === "lcn" ? pick(["unclaimed", "claimed", "cancelled"]) : "unclaimed"
    payRows.push([
      invId,
      randFloat(100, Math.min(ttc, 5000), 2),
      method,
      chance(0.2) ? `Règlement fournisseur ${i}` : null,
      chequeDate,
      claimingDate,
      chequeStatus,
      ctx.userIds[0]!,
      ctx.userIds[0]!,
    ])
  }
  await valuesInsert(client, "supplier_payments",
    ["invoice_id", "amount", "method", "notes", "cheque_date", "claiming_date", "cheque_status", "created_by", "updated_by"],
    payRows)
  return payRows.length
}

async function seedDocumentRelationships(client: Client, ctx: {
  quoteIds: number[]; salesDnIds: number[]; salesInvIds: number[];
  poIds: number[]; purchaseDnIds: number[]; purchaseInvIds: number[];
}): Promise<number> {
  const rels: unknown[][] = []
  // Quote → Delivery Note (50% of quotes get a DN child)
  for (let i = 0; i < 100; i++) {
    if (chance(0.5)) {
      rels.push(["quotes", pick(ctx.quoteIds), "sales_delivery_notes", pick(ctx.salesDnIds)])
    }
  }
  // Delivery Note → Invoice (60% of DNs have an invoice child)
  for (let i = 0; i < 120; i++) {
    if (chance(0.6)) {
      rels.push(["sales_delivery_notes", pick(ctx.salesDnIds), "sales_invoices", pick(ctx.salesInvIds)])
    }
  }
  // PO → Purchase DN (70%)
  for (let i = 0; i < 100; i++) {
    if (chance(0.7)) {
      rels.push(["purchase_orders", pick(ctx.poIds), "purchase_delivery_notes", pick(ctx.purchaseDnIds)])
    }
  }
  // Purchase DN → Purchase Invoice (60%)
  for (let i = 0; i < 100; i++) {
    if (chance(0.6)) {
      rels.push(["purchase_delivery_notes", pick(ctx.purchaseDnIds), "purchase_invoices", pick(ctx.purchaseInvIds)])
    }
  }
  if (rels.length === 0) return 0
  await valuesInsert(client, "document_relationships",
    ["parent_document_type", "parent_document_id", "child_document_type", "child_document_id"],
    rels)
  return rels.length
}

async function seedNotificationsAndSettings(client: Client, ctx: { userIds: number[] }): Promise<void> {
  // Notifications
  const notifRows: unknown[][] = []
  for (let i = 0; i < 100; i++) {
    notifRows.push([
      pick(ctx.userIds),
      pick([
        "Stock faible", "Nouvelle commande", "Paiement reçu", "Facture en retard",
        "Nouveau client", "Réception marchandise", "Alerte budget", "Sauvegarde terminée",
        "Mise à jour disponible", "Rappel rendez-vous",
      ]),
      `Notification automatique #${i + 1} — consulter le tableau de bord.`,
      pick(["info", "warning", "success", "error"]),
      pick(["sales_invoice", "purchase_order", "customer", "supplier", "product", null]),
      randInt(1, 1000),
      pick(["LOW", "MEDIUM", "HIGH"]),
      chance(0.5),
      dateAgoTs(randInt(0, 60), randInt(8, 20), randInt(0, 59)),
    ])
  }
  await valuesInsert(client, "notification",
    ["user_id", "title", "message", "notification_type", "related_entity_type", "related_entity_id", "priority", "is_read", "created_at"],
    notifRows)

  // Notification preferences (one row per user per type)
  const prefRows: unknown[][] = []
  const types = ["stock_alert", "payment_received", "invoice_overdue", "new_order", "budget_alert"]
  for (const uId of ctx.userIds) {
    for (const t of types) {
      prefRows.push([uId, t, true, chance(0.5), chance(0.3), chance(0.5), chance(0.2)])
    }
  }
  await valuesInsert(client, "notification_preference",
    ["user_id", "notification_type", "in_app_enabled", "desktop_enabled", "sound_enabled", "email_enabled", "whatsapp_enabled"],
    prefRows)

  // Settings (one row per user per category)
  const settingRows: unknown[][] = []
  const categories = ["theme", "security", "performance", "notifications", "language"]
  for (const uId of ctx.userIds) {
    for (const cat of categories) {
      const settings = JSON.stringify({
        [cat]: cat === "theme" ? "dark" : (cat === "language" ? "fr" : true),
      })
      settingRows.push([uId, cat, settings])
    }
  }
  await valuesInsert(client, "settings", ["user_id", "category", "settings"], settingRows)
}

async function seedAuditLogs(client: Client, ctx: { userIds: number[] }): Promise<void> {
  const tables = ["customers", "suppliers", "products", "quotes", "sales_invoices", "purchase_orders"]
  const ops = ["INSERT", "UPDATE", "DELETE"]
  const rows: unknown[][] = []
  for (let i = 0; i < 500; i++) {
    rows.push([
      pick(tables),
      randInt(1, 1000),
      pick(ops),
      JSON.stringify({ snapshot: "old_value" }),
      JSON.stringify({ snapshot: "new_value" }),
      pick(ctx.userIds),
      `192.168.${randInt(1, 254)}.${randInt(1, 254)}`,
      dateAgoTs(randInt(0, 90), randInt(8, 18), randInt(0, 59)),
    ])
  }
  await valuesInsert(client, "audit_logs",
    ["table_name", "record_id", "operation", "old_values", "new_values", "changed_by", "ip_address", "created_at"],
    rows)
}

async function printSummary(client: Client, totalMs: number): Promise<void> {
  const counts: Array<{ name: string; rows: number }> = []
  const tables = [
    "appuser", "tax", "categories", "warehouses",
    "customers", "suppliers", "products", "product_components",
    "stock", "stock_movements",
    "workers", "budgets", "expenses", "tasks",
    "customer_product_prices",
    "quotes", "quote_items",
    "sales_delivery_notes", "sales_delivery_note_items",
    "sales_invoices", "sales_invoice_items",
    "sales_returns", "sales_return_items",
    "purchase_orders", "purchase_order_items",
    "purchase_delivery_notes", "purchase_delivery_note_items",
    "purchase_invoices", "purchase_invoice_items",
    "purchase_returns", "purchase_return_items",
    "customer_payments", "supplier_payments",
    "document_relationships",
    "notification", "notification_preference", "settings",
    "audit_logs",
  ]
  for (const t of tables) {
    const r = await client.query<{ count: string }>(`SELECT COUNT(*)::text AS count FROM ${t}`)
    counts.push({ name: t, rows: Number(r.rows[0]!.count) })
  }
  const total = counts.reduce((s, c) => s + c.rows, 0)
  console.log(`\n${BOLD}Summary${RESET} ${DIM}(total ${fmt(total)} rows in ${fmtDuration(totalMs)})${RESET}`)
  const maxName = Math.max(...counts.map((c) => c.name.length))
  for (const c of counts) {
    const dots = ".".repeat(maxName - c.name.length + 2)
    console.log(`  ${DIM}${c.name}${RESET} ${dots} ${BOLD}${fmt(c.rows).padStart(7)}${RESET}`)
  }
  console.log()
}

main()
