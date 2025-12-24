import { NextResponse } from "next/server"
import { getUserSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET() {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const users = await query(
      `SELECT 
        u.id,
        u.username,
        u.email,
        u.role,
        r.name as role_name
      FROM appuser u
      JOIN roles r ON u.role = r.id
      WHERE u.is_active = true
      ORDER BY u.username`,
    )

    return NextResponse.json({ success: true, data: users })
  } catch (error) {
    console.error("Error fetching users:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch users" }, { status: 500 })
  }
}
