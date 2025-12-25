import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { query } from "@/lib/db"
import { hash, compare } from "bcryptjs"

export async function POST(request: Request) {
    const session = await getSession()
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const { currentPassword, newPassword } = await request.json()

        if (!currentPassword || !newPassword) {
            return NextResponse.json({ error: "Missing fields" }, { status: 400 })
        }

        // Verify current password
        const user = await query<any>("SELECT password FROM users WHERE id = $1", [session.id])
        if (user.length === 0) {
            return NextResponse.json({ error: "User not found" }, { status: 404 })
        }

        const isValid = await compare(currentPassword, user[0].password)
        if (!isValid) {
            return NextResponse.json({ error: "Incorrect current password" }, { status: 400 })
        }

        // Update password
        const hashedPassword = await hash(newPassword, 12)
        await query("UPDATE users SET password = $1 WHERE id = $2", [hashedPassword, session.id])

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Error changing password:", error)
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
    }
}
