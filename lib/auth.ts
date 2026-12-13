import bcrypt from "bcryptjs"
import { cookies, headers } from "next/headers"
import { and, eq } from "drizzle-orm"
import { getDb } from "./drizzle"
import { appuser } from "@/drizzle/schema"
import { query } from "./db"
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  createSessionToken,
  verifySessionToken,
} from "./session-token"
import type { UserSession } from "./types"

const SALT_ROUNDS = 12

// Used only to record login attempts in audit_logs.
const LOGIN_MAX_FAILURES_PER_USER = 5
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000 // 15 minutes
const LOGIN_MAX_FAILURES_PER_IP = 20
const LOGIN_WINDOW_MS = 15 * 60 * 1000 // 15 minutes

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}


export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

/**
 * Creates a signed, time-boxed session token:
 *   <userId>.<expiresAtMs>.<random> .<hmac>
 * The token is not stored server-side (stateless), but the HMAC-SHA256
 * signature with the server secret makes it impossible to forge, and the
 * expiry is enforced on every read.
 */
export async function createSession(userId: number | string): Promise<string> {
  return createSessionToken(userId)
}

export async function getSession(): Promise<UserSession | null> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!sessionToken) {
    return null
  }

  const userId = verifySessionToken(sessionToken)
  if (userId === null) {
    return null
  }

  const [user] = await getDb()
    .select({
      id: appuser.id,
      username: appuser.username,
      first_name: appuser.firstName,
      last_name: appuser.lastName,
      email: appuser.email,
      role: appuser.role,
    })
    .from(appuser)
    .where(and(eq(appuser.id, userId), eq(appuser.isActive, true)))
    .limit(1)

  if (!user) {
    return null
  }

  return {
    id: user.id,
    name: `${user.first_name} ${user.last_name}`,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    role: user.role
  }
}

export const getUserSession = getSession

function cookieOptions() {
  return {
    httpOnly: true,
    // Set COOKIE_SECURE=true when the app is served over HTTPS (set automatically under NODE_ENV=production unless overridden).
    secure: (process.env.COOKIE_SECURE ?? (process.env.NODE_ENV === "production" ? "true" : "false")) === "true",
    sameSite: "lax" as const,
    maxAge: SESSION_TTL_SECONDS,
  }
}

export async function login(
  username: string,
  password: string,
): Promise<{ success: boolean; error?: string; session?: UserSession }> {
  const blocked = await checkLoginRateLimit(username)
  if (blocked) {
    return { success: false, error: "Trop de tentatives. Réessayez dans 15 minutes." }
  }

  const isEmail = username.includes("@")

  const [user] = await getDb()
    .select({
      id: appuser.id,
      username: appuser.username,
      first_name: appuser.firstName,
      last_name: appuser.lastName,
      email: appuser.email,
      password: appuser.password,
      role: appuser.role,
    })
    .from(appuser)
    .where(
      and(
        isEmail ? eq(appuser.email, username) : eq(appuser.username, username),
        eq(appuser.isActive, true),
      ),
    )
    .limit(1)

  if (!user) {
    await recordLoginFailure(username, undefined)
    return { success: false, error: "Invalid credentials" }
  }

  const isValid = await verifyPassword(password, user.password!)

  if (!isValid) {
    await recordLoginFailure(username, user.id)
    return { success: false, error: "Invalid credentials" }
  }

  await clearLoginFailures(username)
  await recordLoginEvent("LOGIN_SUCCESS", user.id)
  await setSessionCookie(user.id)

  return {
    success: true,
    session: {
      id: user.id,
      name: `${user.first_name} ${user.last_name}`,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role: user.role
    },
  }
}

export async function loginWithUsername(
  username: string,
  password: string,
): Promise<{ success: boolean; error?: string; session?: UserSession }> {
  return login(username, password)
}

async function setSessionCookie(userId: number): Promise<void> {
  const token = await createSession(userId)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, token, cookieOptions())
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE_NAME)
}

export function requireRole(userRole: string, allowedRoles: string[]): boolean {
  return allowedRoles.includes(userRole)
}

// ── Login rate limiting & auth event logging ─────────────────────────────
export interface LoginAttemptGuard {
  blocked: boolean
  remainingMs: number
  failures: number
}

let rateLimitState: {
  byUser: Map<string, { count: number; firstAt: number; blockedUntil: number }>
  byIp: Map<string, { count: number; firstAt: number }>
} | null = null

function getRateLimitState() {
  if (!rateLimitState) {
    rateLimitState = { byUser: new Map(), byIp: new Map() }
  }
  return rateLimitState
}

export async function getClientIp(): Promise<string | undefined> {
  try {
    const h = await headers()
    const forwarded = h.get("x-forwarded-for")
    return (forwarded ? forwarded.split(",")[0].trim() : undefined) ?? undefined
  } catch {
    return undefined
  }
}

export async function checkLoginRateLimit(username: string): Promise<LoginAttemptGuard | null> {
  const state = getRateLimitState()
  const now = Date.now()

  const perUser = state.byUser.get(username.toLowerCase())
  if (perUser && perUser.blockedUntil > now) {
    return { blocked: true, remainingMs: perUser.blockedUntil - now, failures: perUser.count }
  }

  const ip = await getClientIp()
  const perIp = ip ? state.byIp.get(ip) : undefined
  if (perIp && now - perIp.firstAt < LOGIN_WINDOW_MS && perIp.count >= LOGIN_MAX_FAILURES_PER_IP) {
    return { blocked: true, remainingMs: LOGIN_WINDOW_MS - (now - perIp.firstAt), failures: perIp.count }
  }
  return null
}

async function recordLoginFailure(username: string, userId: number | undefined): Promise<void> {
  const state = getRateLimitState()
  const now = Date.now()
  const key = username.toLowerCase()

  const perUser = state.byUser.get(key)
  if (!perUser || now - perUser.firstAt > LOGIN_WINDOW_MS) {
    state.byUser.set(key, { count: 1, firstAt: now, blockedUntil: 0 })
  } else {
    perUser.count += 1
    if (perUser.count >= LOGIN_MAX_FAILURES_PER_USER) {
      perUser.blockedUntil = now + LOGIN_LOCKOUT_MS
    }
  }

  const ip = await getClientIp()
  if (ip) {
    const perIp = state.byIp.get(ip)
    if (!perIp || now - perIp.firstAt > LOGIN_WINDOW_MS) {
      state.byIp.set(ip, { count: 1, firstAt: now })
    } else {
      perIp.count += 1
    }
  }

  await recordLoginEvent("LOGIN_FAILED", userId, ip)
}

async function clearLoginFailures(username: string): Promise<void> {
  getRateLimitState().byUser.delete(username.toLowerCase())
}

async function recordLoginEvent(operation: string, userId?: number, ipAddress?: string): Promise<void> {
  try {
    if (typeof userId === "number") {
      await query(
        `INSERT INTO audit_logs (table_name, record_id, operation, changed_by, ip_address)
         VALUES ('appuser', $1, $2, $3, $4)`,
        [userId, operation, userId, ipAddress ?? null],
      )
    } else {
      await query(
        `INSERT INTO audit_logs (table_name, record_id, operation, ip_address)
         VALUES ('appuser', NULL, $1, $2)`,
        [operation, ipAddress ?? null],
      )
    }
  } catch (error) {
    // Audit logging must never block authentication itself.
    console.error("Failed to record login event:", error)
  }
}
