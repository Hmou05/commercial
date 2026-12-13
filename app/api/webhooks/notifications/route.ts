import { query, queryOne } from "@/lib/db"
import { type NextRequest, NextResponse } from "next/server"

// Fail closed: the endpoint is disabled until WEBHOOK_SECRET is configured.
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET

export async function POST(request: NextRequest) {
    if (!WEBHOOK_SECRET) {
        return NextResponse.json({ error: "WEBHOOK_SECRET is not configured" }, { status: 503 })
    }

    const secret = request.headers.get("X-Webhook-Secret")

    if (secret !== WEBHOOK_SECRET) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const body = await request.json()
        const {
            username,
            title,
            message,
            notification_type,
            related_entity_type,
            related_entity_id,
            priority = 'LOW'
        } = body

        if (!username || !title) {
            return NextResponse.json({ error: "Username and Title are required" }, { status: 400 })
        }

        // Find user ID from username
        const user = await queryOne<{ id: number }>(
            "SELECT id FROM appuser WHERE username = $1 AND is_active = true",
            [username]
        )

        if (!user) {
            return NextResponse.json({ error: `User '${username}' not found or inactive` }, { status: 404 })
        }

        // Create notification
        await query(
            `
      INSERT INTO notification (
        user_id, title, message, notification_type,
        related_entity_type, related_entity_id, priority, is_read, created_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, false, NOW()
      )
    `,
            [user.id, title, message, notification_type, related_entity_type, related_entity_id, priority],
        )

        return NextResponse.json({
            success: true,
            message: `Notification sent to user '${username}'`
        })
    } catch (error) {
        console.error("Webhook Error:", error)
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
    }
}
