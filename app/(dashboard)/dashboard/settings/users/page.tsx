import { query } from "@/lib/db"
import { UsersManagementClient } from "./users-management-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"


interface UserWithRole {
  id: number
  firstName: string
  lastName: string
  name: string
  username: string
  email: string
  role: string
  role_name: string
  is_active: boolean
  created_at: string
}

interface RoleWithPermissions {
  id: number
  name: string
  value: string
  description: string | null
  permissions: Array<{
    id: number
    resource: string
    action: string
    description: string | null
  }>
}

async function getUsers() {
  return await query<UserWithRole>(`
    SELECT id, first_name as firstName, last_name as lastName, first_name || ' ' || last_name as name, username, email, role, is_active, created_at, role as role_name
    FROM appuser
    ORDER BY created_at DESC
  `)
}

async function getRoles() {
  // Return static roles since Role table doesn't exist in schema
  const roles = [
    { id: 1, name: "Administrator", value: "ADMIN", description: "Full access to all resources" },
    { id: 2, name: "Manager", value: "MANAGER", description: "Can manage most resources" },
    { id: 3, name: "Sales", value: "SALES", description: "Sales user access" },
    { id: 4, name: "Warehouse", value: "WAREHOUSE", description: "Warehouse user access" },
  ]

  const rolesWithPermissions: RoleWithPermissions[] = roles.map(role => ({
    ...role,
    permissions: [] // No permissions table
  }))

  return rolesWithPermissions
}

export default async function UsersManagementPage() {
  const session = await requirePermission("manage_users")
  const [users, roles] = await Promise.all([getUsers(), getRoles()])

  return (
    <div className="space-y-6">
      <PageHeader title="User Management" description="Manage users, roles, and permissions" />
      <UsersManagementClient users={users} roles={roles} />
    </div>
  )
}
