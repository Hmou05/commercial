// Single source of truth for the roles an `appuser` can hold.
//
// `appuser.role` is a VARCHAR(10) code (scripts/schema.sql). These codes are
// what the API accepts and what the UI must submit: a form that posts anything
// else is rejected by the API, so the client and the API read the same list
// from here instead of each keeping its own copy.

export const USER_ROLES = ["ADMIN", "MANAGER", "SALES", "WAREHOUSE"] as const

export type UserRole = (typeof USER_ROLES)[number]

/** Display labels for the role codes. */
export const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrateur",
  MANAGER: "Manager",
  SALES: "Commercial",
  WAREHOUSE: "Magasin",
}

/** Role options for a select, ready to map over. */
export interface UserRoleOption {
  value: UserRole
  label: string
}

export const USER_ROLE_OPTIONS: UserRoleOption[] = USER_ROLES.map((role) => ({
  value: role,
  label: USER_ROLE_LABELS[role],
}))

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (USER_ROLES as readonly string[]).includes(value)
}

/** Password policy enforced by the API on user creation. */
export const MIN_PASSWORD_LENGTH = 8
