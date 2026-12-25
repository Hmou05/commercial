import crypto from "node:crypto"

// Stateless signed session tokens:
//   <userId>.<expiresAtMs>.<nonce> .<HMAC-SHA256(signature)>
// The token carries no server state, but the HMAC signature with the server
// secret makes it impossible to forge, and the expiry is enforced on read.
// Extracted into a dependency-free module so the token logic is unit-testable.

export const SESSION_COOKIE_NAME = "session_token"
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days
export const SESSION_TTL_SECONDS = Math.floor(SESSION_TTL_MS / 1000)

let cachedSecret: Buffer | null = null

function getSessionSecret(): Buffer {
  if (cachedSecret) return cachedSecret
  const secret = process.env.AUTH_SECRET
  if (secret) {
    cachedSecret = Buffer.from(secret, "utf8")
  } else {
    cachedSecret = crypto.randomBytes(32)
  }
  return cachedSecret
}

/** Forget the cached secret — only useful in tests. */
export function resetSessionSecretForTests(): void {
  cachedSecret = null
}

export function createSessionToken(userId: number | string, nowMs: number = Date.now()): string {
  const expiresAt = nowMs + SESSION_TTL_MS
  const nonce = crypto.randomBytes(8).toString("hex")
  const payload = `${userId}.${expiresAt}.${nonce}`
  const signature = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url")
  return `${payload}.${signature}`
}

/** Returns the user id for a valid, unexpired token; null otherwise. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function verifySessionToken(token: string, nowMs: number = Date.now()): string | null {
  const separator = token.lastIndexOf(".")
  if (separator === -1) return null
  const payload = token.slice(0, separator)
  const signature = token.slice(separator + 1)

  const expected = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url")
  const given = Buffer.from(signature)
  const expectedBuf = Buffer.from(expected)
  if (given.length !== expectedBuf.length || !crypto.timingSafeEqual(given, expectedBuf)) {
    return null
  }

  const parts = payload.split(".")
  if (parts.length !== 3) return null
  const userId = parts[0]
  // User ids are UUIDs now; pre-uuid numeric tokens die gracefully here
  // (the cookie is simply treated as absent and the user signs in again).
  if (!UUID_RE.test(userId)) return null
  const expiresAt = Number(parts[1])
  if (!Number.isFinite(expiresAt)) return null
  if (nowMs > expiresAt) return null

  return userId
}
