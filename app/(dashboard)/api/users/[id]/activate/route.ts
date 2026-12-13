import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { getDb } from "@/lib/drizzle"
import { appuser } from "@/drizzle/schema"
import { getSession } from "@/lib/auth"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: idStr } = await params
    const id = Number(idStr)

    await getDb().update(appuser).set({ isActive: true }).where(eq(appuser.id, id))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error activating user:", error)
    return NextResponse.json({ error: "Failed to activate user" }, { status: 500 })
  }
}
