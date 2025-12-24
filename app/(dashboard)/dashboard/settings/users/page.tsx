import { query } from "@/lib/db"
import { UsersManagementClient } from "./users-management-client"

interface UserWithRole {
  id: string
  name: string
  username: string
  email: string
  role: string
  role_name: string
  is_active: boolean
  created_at: string
}

interface RoleWithPermissions {
  id: string
  name: string
  description: string | null
  permissions: Array<{
    id: string
    resource: string
    action: string
    description: string | null
  }>
}

async function getUsers() {
  return await query<UserWithRole>(`
    SELECT id, username as name, username, email, role, is_active, created_at, role as role_name
    FROM appuser
    ORDER BY created_at DESC
  `)
}

async function getRoles() {
  // Return static roles since Role table doesn't exist in schema
  const roles = [
    { id: "ADMIN", name: "Administrator", description: "Full access to all resources" },
    { id: "MANAGER", name: "Manager", description: "Can manage most resources" },
    { id: "USER", name: "User", description: "Standard user access" },
  ]

  const rolesWithPermissions: RoleWithPermissions[] = roles.map(role => ({
    ...role,
    permissions: [] // No permissions table
  }))

  return rolesWithPermissions
}

export default async function UsersManagementPage() {
  const [users, roles] = await Promise.all([getUsers(), getRoles()])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">User Management</h1>
        <p className="text-muted-foreground">Manage users, roles, and permissions</p>
      </div>
      <UsersManagementClient users={users} roles={roles} />
    </div>
  )
}
