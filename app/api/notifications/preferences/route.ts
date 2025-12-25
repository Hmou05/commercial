import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET() {
    const session = await getSession()
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const result = await query<any>(
            "SELECT * FROM notification_preferences WHERE user_id = $1",
            [session.id]
        )

        return NextResponse.json({ data: result })
    } catch (error) {
        console.error("Error fetching preferences:", error)
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getSession()
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const preferences = await request.json()

        if (!Array.isArray(preferences)) {
            return NextResponse.json({ error: "Invalid format" }, { status: 400 })
        }

        // Begin transaction (simulated by sequential queries)
        for (const pref of preferences) {
            const existing = await query<any>(
                "SELECT id FROM notification_preferences WHERE user_id = $1 AND notification_type = $2",
                [session.id, pref.notification_type]
            )

            if (existing.length > 0) {
                await query(
                    `UPDATE notification_preferences 
           SET in_app_enabled = $1, desktop_enabled = $2, sound_enabled = $3, updated_at = NOW()
           WHERE user_id = $4 AND notification_type = $5`,
                    [
                        pref.in_app_enabled,
                        pref.desktop_enabled,
                        pref.sound_enabled,
                        session.id,
                        pref.notification_type,
                    ]
                )
            } else {
                await query(
                    `INSERT INTO notification_preferences 
           (user_id, notification_type, in_app_enabled, desktop_enabled, sound_enabled)
           VALUES ($1, $2, $3, $4, $5)`,
                    [
                        session.id,
                        pref.notification_type,
                        pref.in_app_enabled,
                        pref.desktop_enabled,
                        pref.sound_enabled,
                    ]
                )
            }
        }

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Error saving preferences:", error)
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
    }
}
