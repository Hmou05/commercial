import { desc } from "drizzle-orm"
import { getDb } from "@/lib/drizzle"
import { appuser } from "@/drizzle/schema"
import { getSession } from "@/lib/auth"
import PageHeader from "@/components/layout/PageHeader"
import { UsersManagementClient, type UserRow } from "./users-management-client"
import { USER_ROLE_OPTIONS } from "@/lib/user-roles"

export default async function UsersManagementPage() {
  const session = await getSession()

  const rows = await getDb()
    .select({
      id: appuser.id,
      firstName: appuser.firstName,
      lastName: appuser.lastName,
      username: appuser.username,
      email: appuser.email,
      role: appuser.role,
      isActive: appuser.isActive,
      createdAt: appuser.createdAt,
    })
    .from(appuser)
    .orderBy(desc(appuser.createdAt))

  const users: UserRow[] = rows.map((row) => ({
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    name: `${row.firstName} ${row.lastName}`.trim(),
    username: row.username,
    email: row.email,
    role: row.role,
    isActive: row.isActive ?? false,
    createdAt: row.createdAt ?? "",
  }))

  // Only an admin manages accounts. Everyone else lands here from the
  // "Profil" shortcut in the header and gets their own profile to edit.
  const canManage = session?.role === "ADMIN"
  const currentUserId = session?.id ?? ""

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestion des utilisateurs"
        description={
          canManage
            ? "Gérer les utilisateurs, les rôles et les permissions"
            : "Votre profil et vos accès"
        }
      />
      <UsersManagementClient
        users={users}
        roles={USER_ROLE_OPTIONS}
        currentUserId={currentUserId}
        canManage={canManage}
      />
    </div>
  )
}
