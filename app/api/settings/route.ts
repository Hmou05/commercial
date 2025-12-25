import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET(req: NextRequest) {
    const session = await getSession()
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const category = req.nextUrl.searchParams.get("category")

    if (!category) {
        return NextResponse.json({ error: "Category is required" }, { status: 400 })
    }

    try {
        const result = await query(
            `SELECT settings FROM settings WHERE user_id = $1 AND category = $2`,
            [session.id, category]
        )

        if (result.length === 0) {
            return NextResponse.json({ data: null })
        }

        return NextResponse.json({ data: result[0].settings })
    } catch (error) {
        console.error("Error fetching settings:", error)
        return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    const session = await getSession()
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const body = await req.json()
        const { category, settings } = body

        if (!category || !settings) {
            return NextResponse.json({ error: "Category and settings are required" }, { status: 400 })
        }

        await query(
            `INSERT INTO settings (id, user_id, category, settings)
       VALUES (gen_random_uuid(), $1, $2, $3)
       ON CONFLICT (user_id, category) 
       DO UPDATE SET settings = $3, updated_at = NOW()`,
            [session.id, category, JSON.stringify(settings)]
        )

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Error saving settings:", error)
        return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
    }
}
