"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Shield, Users } from "lucide-react"

interface Role {
  id: number
  name: string
  description: string
  user_count: number
}

interface Permission {
  role_id: number
  permission_name: string
  permission_description: string
}

interface Props {
  roles: Role[]
  permissions: Permission[]
}

export function RolesClient({ roles, permissions }: Props) {
  const getRolePermissions = (roleId: number) => {
    return permissions.filter((p) => p.role_id === roleId)
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {roles.map((role) => {
        const rolePerms = getRolePermissions(role.id)

        return (
          <Card key={role.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  <CardTitle>{role.name}</CardTitle>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>{role.user_count} users</span>
                </div>
              </div>
              <CardDescription>{role.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Permissions</h4>
                <div className="flex flex-wrap gap-2">
                  {rolePerms.length > 0 ? (
                    rolePerms.map((perm, idx) => (
                      <Badge key={idx} variant="secondary">
                        {perm.permission_name}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No permissions assigned</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
