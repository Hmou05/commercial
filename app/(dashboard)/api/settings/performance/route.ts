import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const settings = await req.json()

    // Save performance settings to UserSettings table
    await query(
      `
      INSERT INTO UserSettings (
        user_id, data_refresh_interval, updated_at
      )
      VALUES ($1, $2, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET 
        data_refresh_interval = $2,
        updated_at = NOW()
      `,
      [session.id, settings.dataRefreshInterval],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error saving performance settings:", error)
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
  }
}
