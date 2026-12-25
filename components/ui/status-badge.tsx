import * as React from "react"
import { cn } from "@/lib/utils"

// The one status-pill convention for the whole app. Lightning keeps status
// colors as soft tint backgrounds with dark readable tones; these map to
// Tailwind color families so page code never handcrafts shades again.

export type StatusTone = "green" | "red" | "amber" | "rose" | "blue" | "purple" | "gray"

export const toneClasses: Record<StatusTone, string> = {
  green: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-400",
  red: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-400",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400",
  rose: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-400",
  blue: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-400",
  purple: "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-400",
  gray: "bg-neutral-100 text-neutral-700 dark:bg-neutral-500/15 dark:text-neutral-300",
}

// Canonical name → tone. Anything not listed maps to gray by the callers or
// via `statusTone[status] ?? "gray"`.
export const statusTone: Record<string, StatusTone> = {
  paid: "green",
  validated: "green",
  accepted: "green",
  confirmed: "green",
  received: "green",
  delivered: "green",
  active: "green",
  completed: "blue",
  in_stock: "green",
  "in stock": "green",
  "IN_STOCK": "green",
  partial: "amber",
  pending: "amber",
  low_stock: "amber",
  "low stock": "amber",
  "LOW_STOCK": "amber",
  sent: "blue",
  submitted: "blue",
  out_of_stock: "red",
  "out of stock": "red",
  "OUT_OF_STOCK": "red",
  unpaid: "red",
  rejected: "red",
  cancelled: "red",
  overdue: "rose",
  draft: "gray",
}

export function statusToneOf(status: string | null | undefined): StatusTone {
  if (!status) return "gray"
  return statusTone[status] ?? statusTone[status.toLowerCase()] ?? statusTone[status.toUpperCase()] ?? "gray"
}

export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: StatusTone
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
