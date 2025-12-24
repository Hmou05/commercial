import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const userId = request.headers.get("x-user-id")

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await query(
      `
      UPDATE UserPreferences
      SET 
        notification_email_enabled = $1,
        notification_payment_reminder_days_before = $2,
        notification_payment_reminder_days_after = $3,
        notification_end_of_month_enabled = $4,
        updated_at = NOW()
      WHERE user_id = $5
    `,
      [
        body.emailEnabled,
        body.paymentReminderDaysBefore,
        body.paymentReminderDaysAfter,
        body.endOfMonthEnabled,
        userId,
      ],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating notification settings:", error)
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 })
  }
}
