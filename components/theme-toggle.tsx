"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"

// Clair/sombre switch living in the user menu. next-themes' localStorage is
// the source of truth for the session; the POST to /api/settings/theme is a
// fire-and-forget persistence for future cross-device sync.
export function ThemeToggleItem() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  const isDark = mounted && resolvedTheme === "dark"
  const next = isDark ? "light" : "dark"

  return (
    <DropdownMenuItem
      className="cursor-pointer"
      onClick={() => {
        setTheme(next)
        void fetch("/api/settings/theme", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theme: next }),
        }).catch(() => {})
      }}
    >
      {isDark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
      {isDark ? "Thème clair" : "Thème sombre"}
    </DropdownMenuItem>
  )
}
