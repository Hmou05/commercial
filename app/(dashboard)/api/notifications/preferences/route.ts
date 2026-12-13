import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET(req: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const preferences = await query(
      `
      SELECT * FROM notification_preference
      WHERE user_id = $1
      ORDER BY notification_type
      `,
      [session.id],
    )

    return NextResponse.json({ data: preferences })
  } catch (error) {
    console.error("Error fetching preferences:", error)
    return NextResponse.json({ error: "Failed to fetch preferences" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const preferences = await req.json()

    // Upsert preferences for each notification type
    for (const pref of preferences) {
      await query(
        `
        INSERT INTO notification_preference (
          user_id, notification_type, 
          in_app_enabled, desktop_enabled, sound_enabled
        )
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (user_id, notification_type) 
        DO UPDATE SET
          in_app_enabled = $3,
          desktop_enabled = $4,
          sound_enabled = $5,
          updated_at = NOW()
        `,
        [
          session.id,
          pref.notification_type,
          pref.in_app_enabled ?? true,
          pref.desktop_enabled ?? false,
          pref.sound_enabled ?? false,
        ],
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error saving preferences:", error)
    return NextResponse.json({ error: "Failed to save preferences" }, { status: 500 })
  }
}
