import { Pool, types, type PoolClient } from "pg";
import { AsyncLocalStorage } from "node:async_hooks";

// Force NUMERIC/DECIMAL types to be parsed as numbers (floats)
// OID 1700 is for NUMERIC
types.setTypeParser(1700, (val) => Number.parseFloat(val));

let pool: Pool | null = null
let lastConnectionTime = 0
const CONNECTION_TIMEOUT = 5 * 60 * 1000 // 5 minutes

export function getPool() {  const now = Date.now()

  if (pool && now - lastConnectionTime > CONNECTION_TIMEOUT) {
    pool.end()
    pool = null
  }

  if (!pool) {
    const databaseUrl = process.env.DATABASE_URL
    if (!databaseUrl) {
      throw new Error(
        "Database URL environment variable is not set. Please set DATABASE_URL, POSTGRES_URL, or POSTGRES_PRISMA_URL",
      )
    }
    try {
      pool = new Pool({
        connectionString: databaseUrl,
        max: 20, // Maximum number of clients in the pool
        idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
        connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
      })
    } catch (error) {
      console.error("Failed to initialize database client:", error)
      throw error
    }
  }

  lastConnectionTime = now
  return pool
}

// ── Transactions ─────────────────────────────────────────────────────────
// withTransaction() runs `fn` on a dedicated pooled client inside BEGIN/COMMIT.
// Any query()/queryOne() call made from within `fn` (including nested, via
// other helpers) is routed to that client by the AsyncLocalStorage context —
// existing multi-statement code therefore becomes atomic without changing
// each statement. Nested calls to withTransaction join the outer transaction.
const txStorage = new AsyncLocalStorage<PoolClient>()

export async function withTransaction<T>(fn: () => Promise<T>): Promise<T> {
  if (txStorage.getStore()) {
    // Already inside a transaction: just run within it.
    return fn()
  }

  const client = await getPool().connect()
  try {
    await client.query("BEGIN")
    const result = await txStorage.run(client, fn)
    await client.query("COMMIT")
    return result
  } catch (error) {
    try {
      await client.query("ROLLBACK")
    } catch {
      // Client may already be unusable; release it below either way.
    }
    throw error
  } finally {
    client.release()
  }
}

export async function query<T>(queryText: string, params: unknown[] = []): Promise<T[]> {
  const txClient = txStorage.getStore()
  if (txClient) {
    const result = await txClient.query(queryText, params)
    return result.rows as T[]
  }

  let lastError: Error | null = null

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const poolClient = getPool()
      const result = await poolClient.query(queryText, params)
      return result.rows as T[]
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))

      if (lastError.message.includes("Failed to fetch") || lastError.message.includes("ENOTFOUND")) {
        if (pool) {
          await pool.end()
        }
        pool = null
        if (attempt < 3) {
          await new Promise((resolve) => setTimeout(resolve, 100 * attempt))
        }
      } else {
        break
      }
    }
  }

  throw new Error(`Database query error: ${lastError?.message || "Unknown error"}`)
}

export async function queryOne<T>(queryText: string, params: unknown[] = []): Promise<T | null> {
  const results = await query<T>(queryText, params)
  return results[0] || null
}