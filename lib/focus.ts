// Focus mode: a shared, per-browser session pointer to one party
// (customer or supplier) so every document / payment creation form
// preselects it instead of asking for it again.
//
// The focus lives in a single cookie ("customer:<uuid>" | "supplier:<uuid>").
// This module holds the pure parsing helpers and types only (usable from
// client components); the server-side cookie reads/writes live in
// lib/focus-server.ts and app/(dashboard)/dashboard/focus/actions.ts.

export const FOCUS_COOKIE_NAME = "focus"

export type FocusKind = "customer" | "supplier"

export interface FocusState {
  kind: FocusKind
  id: string
}

export interface FocusableParty {
  kind: FocusKind
  id: string
  name: string
}

export function serializeFocusValue(focus: FocusState): string {
  return `${focus.kind}:${focus.id}`
}

export function parseFocusValue(value: string | undefined | null): FocusState | null {
  if (!value) return null
  const separator = value.indexOf(":")
  if (separator <= 0) return null
  const kind = value.slice(0, separator)
  const id = value.slice(separator + 1)
  if (kind !== "customer" && kind !== "supplier") return null
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null
  return { kind, id }
}
