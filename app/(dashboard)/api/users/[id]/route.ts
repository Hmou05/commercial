import { NextResponse } from "next/server"
import { and, eq, ne } from "drizzle-orm"
import { getDb } from "@/lib/drizzle"
import { appuser } from "@/drizzle/schema"
import { getSession } from "@/lib/auth"
import { isUserRole } from "@/lib/user-roles"

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: idStr } = await params
    const id = idStr

    // An admin can edit anybody; everyone else can only edit their own row,
    // and only the fields of their own profile (the role is not theirs to pick).
    const isAdmin = session.role === "ADMIN"
    const isSelf = id === session.id
    if (!isAdmin && !isSelf) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : ""
    const lastName = typeof body.lastName === "string" ? body.lastName.trim() : ""
    const username = typeof body.username === "string" ? body.username.trim() : ""
    const email = typeof body.email === "string" ? body.email.trim() : ""

    if (!firstName || !username || !email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const db = getDb()

    // Check if email or username is already taken by another user
    const [clash] = await db
      .select({ id: appuser.id })
      .from(appuser)
      .where(and(ne(appuser.id, id), eq(appuser.email, email)))
      .limit(1)
    if (clash) {
      return NextResponse.json({ error: "Email already in use" }, { status: 400 })
    }

    const [clashByName] = await db
      .select({ id: appuser.id })
      .from(appuser)
      .where(and(ne(appuser.id, id), eq(appuser.username, username)))
      .limit(1)
    if (clashByName) {
      return NextResponse.json({ error: "Username already in use" }, { status: 400 })
    }

    const updates: Partial<typeof appuser.$inferInsert> = {
      firstName,
      lastName,
      username,
      email,
      updatedAt: new Date().toISOString(),
    }

    if (isAdmin) {
      if (!isUserRole(body.role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 })
      }
      updates.role = body.role
    }

    await db.update(appuser).set(updates).where(eq(appuser.id, id))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating user:", error)
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: idStr } = await params
    const id = idStr

    // Don't allow deleting yourself
    if (id === session.id) {
      return NextResponse.json({ error: "Cannot delete your own account" }, { status: 400 })
    }

    // Soft delete: dozens of tables reference appuser(id) as created_by /
    // updated_by, so the row has to stay for the audit trail to remain valid.
    // Deactivating is the real "this account is gone" signal.
    await getDb().update(appuser).set({ isActive: false }).where(eq(appuser.id, id))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting user:", error)
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 })
  }
}
