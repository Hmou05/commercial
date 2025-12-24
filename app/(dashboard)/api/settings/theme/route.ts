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

    await query(
      `INSERT INTO user_settings (user_id, theme)
      VALUES ($1, $2)
      ON CONFLICT (user_id)
      DO UPDATE SET theme = $2, updated_at = NOW()`,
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

    const result = await query(`SELECT theme FROM user_settings WHERE user_id = $1`, [session.id])

    const theme = result.length > 0 ? result[0].theme : "light"

    return NextResponse.json({ success: true, theme })
  } catch (error) {
    console.error("Error fetching theme:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch theme" }, { status: 500 })
  }
}
