import { NextResponse } from "next/server"
import { and, eq, ne } from "drizzle-orm"
import { getDb } from "@/lib/drizzle"
import { appuser } from "@/drizzle/schema"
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
    const { firstName, lastName, username, email, role } = body

    const db = getDb()

    // Check if email or username is already taken by another user
    const [clash] = await db
      .select({ id: appuser.id, email: appuser.email, username: appuser.username })
      .from(appuser)
      .where(and(ne(appuser.id, id), eq(appuser.email, String(email))))
      .limit(1)
    if (clash) {
      return NextResponse.json({ error: "Email already in use" }, { status: 400 })
    }

    const [clashByName] = await db
      .select({ id: appuser.id })
      .from(appuser)
      .where(and(ne(appuser.id, id), eq(appuser.username, String(username))))
      .limit(1)
    if (clashByName) {
      return NextResponse.json({ error: "Username already in use" }, { status: 400 })
    }

    if (!["ADMIN", "MANAGER", "SALES", "WAREHOUSE"].includes(String(role))) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 })
    }

    await db
      .update(appuser)
      .set({
        firstName: String(firstName),
        lastName: String(lastName ?? ""),
        username: String(username),
        email: String(email),
        role: String(role),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(appuser.id, id))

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
    const id = Number(idStr)

    // Don't allow deleting yourself
    if (id === session.id) {
      return NextResponse.json({ error: "Cannot delete your own account" }, { status: 400 })
    }

    await getDb().update(appuser).set({ isActive: false }).where(eq(appuser.id, id))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting user:", error)
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 })
  }
}
