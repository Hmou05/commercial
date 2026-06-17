import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: idStr } = await params
    const id = Number(idStr)
    const body = await request.json()
    const { name, firstName, lastName, username, email, role } = body
    const first_name = firstName || (name ? name.split(" ").slice(0, -1).join(" ") || name : username)
    const last_name = lastName || (name ? name.split(" ").pop() || "" : "")

    // Check if email is already taken by another user
    const existingEmail = await query(`SELECT id FROM appuser WHERE email = $1 AND id != $2`, [email, id])
    if (existingEmail.length > 0) {
      return NextResponse.json({ error: "Email already in use" }, { status: 400 })
    }

    // Check if username is already taken by another user
    const existingUsername = await query(`SELECT id FROM appuser WHERE username = $1 AND id != $2`, [username, id])
    if (existingUsername.length > 0) {
      return NextResponse.json({ error: "Username already in use" }, { status: 400 })
    }

    await query(
      `UPDATE appuser SET 
        first_name = $1, last_name = $2, username = $3, email = $4, role = $5, updated_at = NOW()
      WHERE id = $6`,
      [first_name, last_name, username, email, role, id],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating user:", error)
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: number }> }) {
  try {
    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: idStr } = await params
    const id = Number(idStr)

    // Don't allow deleting yourself
    if (id === session.id) {
      return NextResponse.json({ error: "Cannot delete your own account" }, { status: 400 })
    }

    await query(`UPDATE appuser SET is_active = false WHERE id = $1`, [id])

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting user:", error)
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 })
  }
}
