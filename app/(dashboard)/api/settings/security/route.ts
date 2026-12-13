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

    // Save security settings to UserSettings table
    await query(
      `
      INSERT INTO UserSettings (
        user_id, updated_at
      )
      VALUES ($1, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET updated_at = NOW()
      `,
      [session.id],
    )

    // TODO: Store actual security settings in a dedicated table
    console.log("Security settings saved:", settings)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error saving security settings:", error)
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
  }
}
