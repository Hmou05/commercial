import { type NextRequest, NextResponse } from "next/server"
import { getUserSession } from "@/lib/auth"
import { query, queryOne } from "@/lib/db"

// User theme is stored in the settings table (category "theme").
export async function POST(request: NextRequest) {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { theme } = await request.json()

    await query(
      `INSERT INTO settings (user_id, category, settings)
       VALUES ($1, 'theme', jsonb_build_object('value', $2::text))
       ON CONFLICT (user_id, category)
       DO UPDATE SET settings = jsonb_build_object('value', $2::text), updated_at = NOW()`,
      [session.id, String(theme)],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating theme:", error)
    return NextResponse.json({ success: false, error: "Failed to update theme" }, { status: 500 })
  }
}

export async function GET() {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const row = await queryOne<{ theme: string | null }>(
      `SELECT settings->>'value' AS theme FROM settings WHERE user_id = $1 AND category = 'theme'`,
      [session.id],
    )

    return NextResponse.json({ success: true, theme: row?.theme ?? "light" })
  } catch (error) {
    console.error("Error fetching theme:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch theme" }, { status: 500 })
  }
}
