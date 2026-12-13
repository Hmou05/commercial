import { type NextRequest, NextResponse } from "next/server"
import { getUserSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function GET() {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tasks = await query(
      `SELECT 
        t.*,
        u.username as assigned_to_name
      FROM tasks t
      LEFT JOIN appuser u ON t.assigned_to = u.id
      ORDER BY 
        CASE t.priority
          WHEN 'URGENT' THEN 1
          WHEN 'HIGH' THEN 2
          WHEN 'MEDIUM' THEN 3
          WHEN 'LOW' THEN 4
        END,
        t.due_date ASC NULLS LAST,
        t.created_at DESC`,
    )

    return NextResponse.json({ success: true, data: tasks })
  } catch (error) {
    console.error("Error fetching tasks:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch tasks" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { title, description, priority, status, assigned_to, due_date, task_type } = body

    const result = await query(
      `INSERT INTO tasks (
        title, description, priority, status, assigned_to, due_date, task_type, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [title, description, priority, status, assigned_to, due_date, task_type, session.id],
    )

    return NextResponse.json({ success: true, data: result[0] })
  } catch (error) {
    console.error("Error creating task:", error)
    return NextResponse.json({ success: false, error: "Failed to create task" }, { status: 500 })
  }
}
