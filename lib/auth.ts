import bcrypt from "bcryptjs"
import { cookies } from "next/headers"
import { queryOne } from "./db"
import type { appuser, UserSession } from "./types"

const SESSION_COOKIE_NAME = "session_token"
const SALT_ROUNDS = 12

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}


export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function createSession(userId: number | string): Promise<string> {
  const token = `${userId}_${Date.now()}_${Math.random().toString(36).substring(7)}`
  return token
}

export async function getSession(): Promise<UserSession | null> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!sessionToken) {
    return null
  }

  const userIdStr = sessionToken.split("_")[0]
  const userId = Number(userIdStr)

  if (!userId || isNaN(userId)) {
    return null
  }

  const user = await queryOne<appuser>(
    `
    SELECT id, username, first_name, last_name, email, role
    FROM appuser
    WHERE id = $1 AND is_active = true
  `,
    [userId],
  )

  if (!user) {
    return null
  }

  return {
    id: user.id,
    name: `${user.first_name} ${user.last_name}`,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    role: user.role.toUpperCase()
  }
}

export const getUserSession = getSession

export async function login(
  username: string,
  password: string,
): Promise<{ success: boolean; error?: string; session?: UserSession }> {
  const isEmail = username.includes("@")

  const user = await queryOne<appuser>(
    `
    SELECT id, username, first_name, last_name, email, password, role
    FROM appuser
    WHERE ${isEmail ? "email" : "username"} = $1 AND is_active = true
  `,
    [username],
  )

  if (!user) {
    return { success: false, error: "Invalid credentials" }
  }

  const isValid = await verifyPassword(password, user.password!)

  if (!isValid) {
    return { success: false, error: "Invalid credentials" }
  }

  const token = await createSession(user.id)
  const cookieStore = await cookies()

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  })

  return {
    success: true,
    session: {
      id: user.id,
      name: `${user.first_name} ${user.last_name}`,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role: user.role.toUpperCase()
    },
  }
}

export async function loginWithUsername(
  username: string,
  password: string,
): Promise<{ success: boolean; error?: string; session?: UserSession }> {
  const user = await queryOne<appuser>(
    `
    SELECT id, username, first_name, last_name, email, password, role
    FROM appuser
    WHERE username = $1 AND is_active = true
  `,
    [username],
  )

  if (!user) {
    return { success: false, error: "Invalid credentials" }
  }

  const isValid = await verifyPassword(password, user.password!)

  if (!isValid) {
    return { success: false, error: "Invalid credentials" }
  }

  const token = await createSession(user.id)
  const cookieStore = await cookies()

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  })

  return {
    success: true,
    session: {
      id: user.id,
      name: `${user.first_name} ${user.last_name}`,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role: user.role.toUpperCase(),
    },
  }
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE_NAME)
}

export function requireRole(userRole: string, allowedRoles: string[]): boolean {
  return allowedRoles.includes(userRole)
}

import type { Permission, Role } from "./permissions"
import { hasPermission } from "./permissions"
import { redirect } from "next/navigation"

export async function requirePermission(permission: Permission): Promise<UserSession> {
  const session = await getSession()
  if (!session) {
    redirect("/login")
  }
  if (!hasPermission(session.role as Role, permission)) {
    redirect("/dashboard")
  }
  return session
}
