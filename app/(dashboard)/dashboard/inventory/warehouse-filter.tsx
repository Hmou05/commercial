"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Warehouse } from "lucide-react"
import type { WarehouseOption } from "./page"

interface WarehouseFilterProps {
  warehouses: WarehouseOption[]
  /** Currently selected warehouse id, or null for "all". */
  selected: number | null
}

export function WarehouseFilter({ warehouses, selected }: WarehouseFilterProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleChange = (value: string) => {
    const next = value === "all" ? "/dashboard/inventory" : `/dashboard/inventory?entrepot=${value}`
    startTransition(() => {
      router.push(next)
    })
  }

  return (
    <div className="flex items-center gap-2">
      <Warehouse className="h-4 w-4 text-muted-foreground" />
      <Select value={selected === null ? "all" : String(selected)} onValueChange={handleChange}>
        <SelectTrigger className="w-60">
          <SelectValue />
          {isPending && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />}
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les entrepôts</SelectItem>
          {warehouses.map((w) => (
            <SelectItem key={w.id} value={String(w.id)}>
              {w.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
