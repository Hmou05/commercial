// Focus bar: the persistent strip under the module tabs showing the party
// currently in focus. Server side (reads the focus cookie + label); the
// interactive picker is focus-bar-client.tsx.
import { queryOne } from "@/lib/db"
import { getFocus } from "@/lib/focus-server"
import { FocusBarClient } from "./focus-bar-client"

export async function FocusBar() {
  const focus = await getFocus()

  if (!focus) {
    return <FocusBarClient focus={null} focusLabel={null} />
  }

  const table = focus.kind === "customer" ? "customers" : "suppliers"
  const row = await queryOne<{ name: string }>(
    `SELECT name FROM ${table} WHERE id = $1`,
    [focus.id],
  )
  if (!row) {
    // The party was deleted since the focus was set: treat the cookie as stale.
    return <FocusBarClient focus={null} focusLabel={null} />
  }

  return <FocusBarClient focus={focus} focusLabel={row.name} />
}
