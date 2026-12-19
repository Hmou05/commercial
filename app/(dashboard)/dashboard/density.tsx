"use client"

import { useCallback, useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"
import { Rows2, Rows3 } from "lucide-react"

export type Density = "compact" | "comfortable"

const STORAGE_KEY = "dashboard-density"
const CHANGE_EVENT = "dashboard-density-change"

// SSR and first client render agree on the default, so server HTML and
// hydration match; a stored preference is picked up right after hydration
// (same settle-in swap as the theme toggle).
function getServerSnapshot(): Density {
  return "compact"
}

function getSnapshot(): Density {
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === "comfortable") {
      return "comfortable"
    }
  } catch {
    // Private mode / blocked storage: keep the default.
  }
  return "compact"
}

function subscribe(callback: () => void) {
  // "storage" fires for other tabs; the custom event covers same-tab writes.
  window.addEventListener("storage", callback)
  window.addEventListener(CHANGE_EVENT, callback)
  return () => {
    window.removeEventListener("storage", callback)
    window.removeEventListener(CHANGE_EVENT, callback)
  }
}

export function useDensity() {
  const density = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setDensity = useCallback((next: Density) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Non-fatal: the preference just won't survive a reload.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }, [])

  const toggle = useCallback(() => {
    setDensity(getSnapshot() === "compact" ? "comfortable" : "compact")
  }, [setDensity])

  return { density, setDensity, toggle }
}

export function DensityToggle() {
  const { density, toggle } = useDensity()
  const compact = density === "compact"

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={toggle}
      className="h-8 gap-1.5 text-xs"
      title={compact ? "Passer en mode confortable" : "Passer en mode compact"}
    >
      {compact ? <Rows3 className="h-3.5 w-3.5" /> : <Rows2 className="h-3.5 w-3.5" />}
      {compact ? "Compact" : "Confortable"}
    </Button>
  )
}
