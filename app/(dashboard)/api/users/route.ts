import { NextResponse } from "next/server"
import { getUserSession, hashPassword } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET() {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const users = await query(
      `SELECT 
        id,
        first_name,
        last_name,
        username,
        email,
        role,
        is_active,
        created_at
      FROM appuser
      ORDER BY username`,
    )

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

    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 })
    }

    if (!["ADMIN", "MANAGER", "SALES", "WAREHOUSE"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 })
    }

    // Check if user already exists
    const existingUser = await query(`SELECT id FROM appuser WHERE username = $1 OR email = $2`, [username, email])
    if (existingUser.length > 0) {
      return NextResponse.json({ error: "Username or email already in use" }, { status: 400 })
    }

    // Store only the bcrypt hash of the password.
    const passwordHash = await hashPassword(password)

    await query(
      `INSERT INTO appuser (first_name, last_name, username, email, password, role, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [firstName || username, lastName || "", username, email, passwordHash, role, true],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error creating user:", error)
    return NextResponse.json({ success: false, error: "Failed to create user" }, { status: 500 })
  }
}
