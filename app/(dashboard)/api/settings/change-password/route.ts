import { type NextRequest, NextResponse } from "next/server"
import { getSession, verifyPassword, hashPassword } from "@/lib/auth"
import { query } from "@/lib/db"

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { currentPassword, newPassword } = await req.json()

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 })
    }

    // Verify current password
    const user = await query(`SELECT password FROM appuser WHERE id = $1`, [session.id])

    if (user.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // The stored value is a bcrypt hash (older rows created before hashing
    // existed are re-hashed by the auth migration script).
    const isValid = await verifyPassword(currentPassword, (user[0] as any).password)
    if (!isValid) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 401 })
    }

    // Update password
    await query(`UPDATE appuser SET password = $1, updated_at = NOW() WHERE id = $2`, [
      await hashPassword(newPassword),
      session.id,
    ])

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error changing password:", error)
    return NextResponse.json({ error: "Failed to change password" }, { status: 500 })
  }
}
