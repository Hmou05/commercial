"use server"

import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { applyFocusToCookieStores } from "@/lib/focus-server"
import { FOCUS_COOKIE_NAME, parseFocusValue, type FocusKind, type FocusState, type FocusableParty } from "@/lib/focus"
import { cookies } from "next/headers"

export interface FocusListResult {
  success: boolean
  error?: string
  focus?: FocusState | null
  focusLabel?: string | null
  parties?: FocusableParty[]
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function readFocusDetail(focus: { kind: FocusKind; id: string } | null): Promise<
  { focus: FocusState | null; focusLabel: string | null }
> {
  if (!focus) return { focus: null, focusLabel: null }
  const table = focus.kind === "customer" ? "customers" : "suppliers"
  const row = await queryOne<{ name: string }>(
    `SELECT name FROM ${table} WHERE id = $1`,
    [focus.id],
  )
  if (!row) return { focus: null, focusLabel: null }
  return { focus, focusLabel: row.name }
}

// Parties that can be focused: customers and suppliers in one list.
export async function listFocusableParties(): Promise<FocusListResult> {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const rows = await query<FocusableParty>(`
      SELECT 'customer' AS kind, id, name FROM customers
      UNION ALL
      SELECT 'supplier' AS kind, id, name FROM suppliers
      ORDER BY kind, name
    `)

    const cookieStore = await cookies()
    const detail = await readFocusDetail(parseFocusValue(cookieStore.get(FOCUS_COOKIE_NAME)?.value))

    return {
      success: true,
      parties: rows,
      focus: detail.focus,
      focusLabel: detail.focusLabel,
    }
  } catch (error) {
    console.error("List focusable parties error:", error)
    return { success: false, error: "Impossible de charger la liste des partenaires." }
  }
}

// Sets (or clears when id is null) the focused party. The cookie is shared
// by every document / payment creation form via getFocus in server pages.
export async function setFocus(kind: FocusKind | null, id: string | null): Promise<FocusListResult> {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  try {
    if (kind && id) {
      if (kind !== "customer" && kind !== "supplier") {
        return { success: false, error: "Type de focus invalide." }
      }
      if (!UUID_RE.test(id)) {
        return { success: false, error: "Identifiant de focus invalide." }
      }
      const table = kind === "customer" ? "customers" : "suppliers"
      const party = await queryOne<{ name: string }>(`SELECT name FROM ${table} WHERE id = $1`, [id])
      if (!party) {
        return { success: false, error: "Partenaire introuvable." }
      }

      await applyFocusToCookieStores({ kind, id })

      revalidatePath("/", "layout")
      return { success: true, focus: { kind, id }, focusLabel: party.name }
    }

    // Clear focus.
    await applyFocusToCookieStores(null)

    revalidatePath("/", "layout")
    return { success: true, focus: null, focusLabel: null }
  } catch (error) {
    console.error("Set focus error:", error)
    return { success: false, error: "Impossible de définir le focus." }
  }
}
