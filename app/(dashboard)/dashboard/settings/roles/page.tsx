import { query } from "@/lib/db"
import { RolesClient } from "./roles-client"

interface Role {
  id: string
  name: string
  description: string
  user_count: number
}

async function getRoles() {
  // Static roles since Role table doesn't exist
  const staticRoles = [
    { id: "ADMIN", name: "Administrator", description: "Full access to all resources" },
    { id: "MANAGER", name: "Manager", description: "Can manage most resources" },
    { id: "USER", name: "User", description: "Standard user access" },
  ]

  const roles = await Promise.all(staticRoles.map(async (role) => {
    const count = await query<{ count: string }>(`SELECT COUNT(*) as count FROM appuser WHERE role = $1`, [role.id])
    return {
      ...role,
      user_count: parseInt(count[0].count)
    }
  }))

  return roles
}

async function getRolePermissions() {
  return [] // No permissions table
}

export default async function RolesPermissionsPage() {
  const [roles, permissions] = await Promise.all([getRoles(), getRolePermissions()])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Roles & Permissions</h1>
        <p className="text-muted-foreground">Manage user roles and their permissions</p>
      </div>
      <RolesClient roles={roles} permissions={permissions} />
    </div>
  )
}
