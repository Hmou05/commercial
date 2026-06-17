import { query } from "@/lib/db"
import { RolesClient } from "./roles-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"


interface Role {
  id: number
  name: string
  description: string
  user_count: number
}

async function getRoles() {
  // Static roles since Role table doesn't exist
  const staticRoles = [
    { id: 1, name: "Administrator", description: "Full access to all resources" },
    { id: 2, name: "Manager", description: "Can manage most resources" },
    { id: 3, name: "User", description: "Standard user access" },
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
  const session = await requirePermission("manage_settings")
  const [roles, permissions] = await Promise.all([getRoles(), getRolePermissions()])

  return (
    <div className="space-y-6">
      <PageHeader title="Roles & Permissions" description="Manage user roles and their permissions" />
      <RolesClient roles={roles} permissions={permissions} />
    </div>
  )
}
