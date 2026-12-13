"use client"

import type { ReactNode } from "react"
import { hasPermission, hasAnyPermission, hasAllPermissions, type Permission, type Role } from "@/lib/permissions"
import { AlertCircle } from "lucide-react"

interface PermissionGateProps {
  children: ReactNode
  permission?: Permission
  permissions?: Permission[]
  requireAll?: boolean
  userRole: Role
  fallback?: ReactNode
}

export function PermissionGate({
  children,
  permission,
  permissions,
  requireAll = false,
  userRole,
  fallback,
}: PermissionGateProps) {
  let hasAccess = false

  if (permission) {
    hasAccess = hasPermission(userRole, permission)
  } else if (permissions) {
    hasAccess = requireAll ? hasAllPermissions(userRole, permissions) : hasAnyPermission(userRole, permissions)
  }

  if (!hasAccess) {
    return fallback || <PermissionDenied />
  }

  return <>{children}</>
}

function PermissionDenied() {
  return (
    <div className="flex items-center justify-center p-8">
      <div className="text-center">
        <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <h3 className="font-semibold mb-2">Access Denied</h3>
        <p className="text-muted-foreground text-sm">You don't have permission to view this content</p>
      </div>
    </div>
  )
}
