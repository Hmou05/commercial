import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { query } from "@/lib/db"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { UsersManagementClient } from "./users-client"

async function getUsers() {
  try {
    const users = await query<any>(`
      SELECT 
        u.id, 
        u.username, 
        u.email, 
        u.role, 
        r.name as role_name,
        u.created_at,
        u.is_active
      FROM appuser u
      LEFT JOIN Role r ON u.role = r.id
      ORDER BY u.created_at DESC
    `)
    return users || []
  } catch (error) {
    console.error("Error fetching users:", error)
    return []
  }
}

export default async function UsersPage() {
  const session = await getSession()

  if (!session || session.role !== "ADMIN") {
    redirect("/dashboard")
  }

  const users = await getUsers()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">User Management</h1>
          <p className="text-muted-foreground">Manage system users and permissions</p>
        </div>
        <Button>Add User</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
        </CardHeader>
        <CardContent>
          <UsersManagementClient initialUsers={users} />
        </CardContent>
      </Card>
    </div>
  )
}
