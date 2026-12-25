"use client"

import { useMemo, useState } from "react"
import { ArrowDown, ArrowUp, ChevronsUpDown, Search } from "lucide-react"
import { formatDate, formatCurrency, cn } from "@/lib/utils"

export interface DnOption {
  id: string
  delivery_note_number: number | string
  date: string
  total_ttc: number
}

type SortKey = "number" | "date" | "amount"
type SortDir = "asc" | "desc"

const COLUMNS: Array<{ key: SortKey; label: string; align: "left" | "right" }> = [
  { key: "number", label: "N° BL", align: "left" },
  { key: "date", label: "Date", align: "left" },
  { key: "amount", label: "Montant", align: "right" },
]

/**
 * Sortable, searchable delivery-note picker used by the "Depuis Bons de
 * Livraison" tab of the invoice forms. Rows toggle selection via onToggle;
 * selection highlight stays in sync with selectedIds.
 */
export function DnSelectorTable<T extends DnOption>({
  dns,
  selectedIds,
  onToggle,
}: {
  dns: T[]
  selectedIds: string[]
  onToggle: (dn: T) => void
}) {
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "date", dir: "desc" })

  const toggleSort = (key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    )
  }

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = dns.filter((dn) => {
      if (!query) return true
      return (
        String(dn.delivery_note_number ?? "").toLowerCase().includes(query) ||
        formatDate(dn.date).includes(query) ||
        String(dn.total_ttc ?? "").includes(query)
      )
    })
    const factor = sort.dir === "asc" ? 1 : -1
    return [...filtered].sort((a, b) => {
      if (sort.key === "number") {
        const na = Number(a.delivery_note_number)
        const nb = Number(b.delivery_note_number)
        if (Number.isFinite(na) && Number.isFinite(nb)) return (na - nb) * factor
        return String(a.delivery_note_number).localeCompare(String(b.delivery_note_number)) * factor
      }
      if (sort.key === "date") {
        return (new Date(a.date).getTime() - new Date(b.date).getTime()) * factor
      }
      return (Number(a.total_ttc) - Number(b.total_ttc)) * factor
    })
  }, [dns, search, sort])

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          placeholder="Rechercher un BL…"
          className="w-full pl-8 pr-4 py-2 text-sm border rounded-md"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="border rounded-md max-h-72 overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-muted">
            <tr>
              {COLUMNS.map((column) => {
                const active = sort.key === column.key
                return (
                  <th
                    key={column.key}
                    className={cn(
                      "py-2 px-3 font-medium",
                      column.align === "right" ? "text-right" : "text-left",
                    )}
                  >
                    <button
                      type="button"
                      className={cn(
                        "inline-flex items-center gap-1 hover:text-foreground",
                        active ? "text-foreground" : "text-muted-foreground",
                      )}
                      onClick={() => toggleSort(column.key)}
                    >
                      {column.label}
                      {active && sort.dir === "asc" ? (
                        <ArrowUp className="h-3.5 w-3.5" />
                      ) : active ? (
                        <ArrowDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                      )}
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((dn) => {
              const isSelected = selectedIds.includes(dn.id)
              return (
                <tr
                  key={dn.id}
                  className={cn(
                    "cursor-pointer transition-colors",
                    isSelected ? "bg-primary/10 hover:bg-primary/15" : "hover:bg-muted/50",
                  )}
                  onClick={() => onToggle(dn)}
                >
                  <td className={cn("py-2.5 px-3 border-l-4", isSelected ? "border-l-primary" : "border-l-transparent")}>
                    {dn.delivery_note_number}
                  </td>
                  <td className="py-2.5 px-3">{formatDate(dn.date)}</td>
                  <td className="text-right py-2.5 px-3 font-medium">{formatCurrency(dn.total_ttc)}</td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} className="py-6 text-center text-muted-foreground">
                  Aucun résultat.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
