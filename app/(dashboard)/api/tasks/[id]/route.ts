import { type NextRequest, NextResponse } from "next/server"
import { getUserSession } from "@/lib/auth"
import { query } from "@/lib/db"

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: idStr } = await params
    const id = Number(idStr)
    const body = await request.json()
    const { title, description, priority, status, assigned_to, due_date, task_type } = body

    const result = await query(
      `UPDATE tasks
      SET 
        title = $1,
        description = $2,
        priority = $3,
        status = $4,
        assigned_to = $5,
        due_date = $6,
        task_type = $7,
        updated_by = $8,
        updated_at = NOW(),
        completed_at = CASE WHEN $4 = 'COMPLETED' THEN NOW() ELSE completed_at END
      WHERE id = $9
      RETURNING *`,
      [title, description, priority, status, assigned_to, due_date, task_type, session.id, id],
    )

    return NextResponse.json({ success: true, data: result[0] })
  } catch (error) {
    console.error("Error updating task:", error)
    return NextResponse.json({ success: false, error: "Failed to update task" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: number }> }) {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: idStr } = await params
    const id = Number(idStr)

    await query(
      `DELETE FROM tasks WHERE id = $1`,
      [id],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting task:", error)
    return NextResponse.json({ success: false, error: "Failed to delete task" }, { status: 500 })
  }
}
