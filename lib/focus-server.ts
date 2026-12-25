// Server-side focus reads: pages call getFocus() to preselect the focused
// party in document / payment creation forms. Writes go through the server
// actions in app/(dashboard)/dashboard/focus/actions.ts.
import { cookies } from "next/headers"
import {
  FOCUS_COOKIE_NAME,
  parseFocusValue,
  serializeFocusValue,
  type FocusState,
} from "./focus"

export async function getFocus(): Promise<FocusState | null> {
  try {
    const cookieStore = await cookies()
    return parseFocusValue(cookieStore.get(FOCUS_COOKIE_NAME)?.value)
  } catch {
    return null
  }
}

export async function applyFocusToCookieStores(focus: FocusState | null): Promise<void> {
  const cookieStore = await cookies()
  if (!focus) {
    cookieStore.delete(FOCUS_COOKIE_NAME)
    return
  }
  cookieStore.set(FOCUS_COOKIE_NAME, serializeFocusValue(focus), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // one week of "I am working with this party"
  })
}
