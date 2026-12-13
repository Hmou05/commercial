import { getSession } from "@/lib/auth"
import { query } from "@/lib/db"
import { type NextRequest, NextResponse } from "next/server"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id: notificationIdStr } = await params
    const notificationId = Number(notificationIdStr)
    const body = await request.json()
    const { is_read } = body

    await query(
      `UPDATE notification
      SET is_read = $1
      WHERE id = $2 AND user_id = $3`,
      [is_read, notificationId, session.id],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating notification:", error)
    return NextResponse.json({ error: "Failed to update notification" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id: notificationIdStr } = await params
    const notificationId = Number(notificationIdStr)

    await query(
      `DELETE FROM notification
      WHERE id = $1 AND user_id = $2`,
      [notificationId, session.id],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting notification:", error)
    return NextResponse.json({ error: "Failed to delete notification" }, { status: 500 })
  }
}
