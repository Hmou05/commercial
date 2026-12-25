import { NextResponse } from "next/server"
import { asc, eq, or } from "drizzle-orm"
import { getDb } from "@/lib/drizzle"
import { appuser } from "@/drizzle/schema"
import { getUserSession, hashPassword } from "@/lib/auth"
import { MIN_PASSWORD_LENGTH, isUserRole } from "@/lib/user-roles"

export async function GET() {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const users = await getDb()
      .select({
        id: appuser.id,
        firstName: appuser.firstName,
        lastName: appuser.lastName,
        username: appuser.username,
        email: appuser.email,
        role: appuser.role,
        isActive: appuser.isActive,
        createdAt: appuser.createdAt,
      })
      .from(appuser)
      .orderBy(asc(appuser.username))

    return NextResponse.json({ success: true, data: users })
  } catch (error) {
    console.error("Error fetching users:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch users" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getUserSession()
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { firstName, lastName, username, email, password, role } = await request.json()

    if (!username || !email || !password || !role) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json(
        { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` },
        { status: 400 },
      )
    }

    if (!isUserRole(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 })
    }

    const db = getDb()

    // Check if the username or email is already taken.
    const [existing] = await db
      .select({ id: appuser.id })
      .from(appuser)
      .where(or(eq(appuser.username, username), eq(appuser.email, email)))
      .limit(1)
    if (existing) {
      return NextResponse.json({ error: "Username or email already in use" }, { status: 400 })
    }

    // Store only the bcrypt hash of the password.
    const passwordHash = await hashPassword(password)

    await db.insert(appuser).values({
      firstName: firstName || username,
      lastName: lastName || "",
      username,
      email,
      password: passwordHash,
      role,
      isActive: true,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error creating user:", error)
    return NextResponse.json({ success: false, error: "Failed to create user" }, { status: 500 })
  }
}
