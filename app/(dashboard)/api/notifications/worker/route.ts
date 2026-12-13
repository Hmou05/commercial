import { NextResponse } from "next/server"
import { processScheduledNotifications } from "@/lib/notification-scheduler"

export const dynamic = "force-dynamic"

// Cron-triggered endpoint: requires a bearer token that matches CRON_SECRET.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    // Fail closed when the secret is not configured at all.
    return NextResponse.json(
      { success: false, error: "CRON_SECRET is not configured" },
      { status: 503 }
    )
  }

  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const result = await processScheduledNotifications()
    return NextResponse.json(result)
  } catch (error) {
    console.error("Error in notification worker API:", error)
    return NextResponse.json(
      { success: false, error: "Failed to process notifications" },
      { status: 500 }
    )
  }
}
