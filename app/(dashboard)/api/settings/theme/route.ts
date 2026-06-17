import { type NextRequest, NextResponse } from "next/server"
import { getUserSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { theme } = await request.json()

    // Use the existing `settings` JSONB table (category='theme')
    await query(
      `INSERT INTO settings (user_id, category, settings, updated_at)
      VALUES ($1, 'theme', jsonb_build_object('theme', $2::text), NOW())
      ON CONFLICT (user_id, category)
      DO UPDATE SET settings = jsonb_build_object('theme', $2::text), updated_at = NOW()`,
      [session.id, theme],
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

    const result = await query(
      `SELECT settings FROM settings WHERE user_id = $1 AND category = 'theme'`,
      [session.id],
    )

    const theme = result.length > 0 ? (result[0] as any).settings?.theme ?? "light" : "light"

    return NextResponse.json({ success: true, theme })
  } catch (error) {
    console.error("Error fetching theme:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch theme" }, { status: 500 })
  }
}
