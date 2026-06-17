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

    // Save performance settings using the existing `settings` JSONB table
    await query(
      `
      INSERT INTO settings (user_id, category, settings, updated_at)
      VALUES ($1, 'performance', $2::jsonb, NOW())
      ON CONFLICT (user_id, category)
      DO UPDATE SET settings = $2::jsonb, updated_at = NOW()
      `,
      [session.id, JSON.stringify(settings)],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error saving performance settings:", error)
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
  }
}
