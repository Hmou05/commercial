import { getSession } from "@/lib/auth"
import { query } from "@/lib/db"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const session = await getSession()

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const unreadOnly = request.nextUrl.searchParams.get("unread") === "true"

  try {
    let sql = `
      SELECT 
        id,
        title,
        message,
        notification_type,
        related_entity_type,
        related_entity_id,
        is_read,
        priority,
        created_at
      FROM notification
      WHERE user_id = $1
    `

    if (unreadOnly) {
      sql += ` AND is_read = false`
    }

    sql += ` ORDER BY created_at DESC LIMIT 50`

    const notifications = await query(sql, [session.id])

    return NextResponse.json({
      data: notifications,
      unreadCount: unreadOnly ? notifications.length : undefined,
    })
  } catch (error) {
    console.error("Error fetching notifications:", error)
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession()

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { title, message, notification_type, related_entity_type, related_entity_id } = body

    await query(
      `
      INSERT INTO notification (
        user_id, title, message, notification_type,
        related_entity_type, related_entity_id, is_read, created_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, false, NOW()
      )
    `,
      [session.id, title, message, notification_type, related_entity_type, related_entity_id],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error creating notification:", error)
    return NextResponse.json({ error: "Failed to create notification" }, { status: 500 })
  }
}
