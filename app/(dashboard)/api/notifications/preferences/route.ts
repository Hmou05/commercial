import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET(req: NextRequest) {
  const session = await getSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const preferences = await query(
      `
      SELECT * FROM NotificationPreference
      WHERE user_id = $1
      ORDER BY notification_type
      `,
      [session.user.id],
    )

    return NextResponse.json({ data: preferences })
  } catch (error) {
    console.error("Error fetching preferences:", error)
    return NextResponse.json({ error: "Failed to fetch preferences" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const preferences = await req.json()

    // Upsert preferences for each notification type
    for (const pref of preferences) {
      await query(
        `
        INSERT INTO NotificationPreference (
          id, user_id, notification_type, 
          in_app_enabled, email_enabled, whatsapp_enabled, 
          desktop_enabled, sound_enabled
        )
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_id, notification_type) 
        DO UPDATE SET
          in_app_enabled = $3,
          email_enabled = $4,
          whatsapp_enabled = $5,
          desktop_enabled = $6,
          sound_enabled = $7,
          updated_at = NOW()
        `,
        [
          session.user.id,
          pref.notification_type,
          pref.in_app_enabled ?? true,
          pref.email_enabled ?? false,
          pref.whatsapp_enabled ?? false,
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
