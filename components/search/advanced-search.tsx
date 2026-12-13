"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, X, Filter } from "lucide-react"

export interface SearchFilter {
  field: string
  operator: "equals" | "contains" | "startsWith" | "endsWith" | "greaterThan" | "lessThan" | "between"
  value: string
  value2?: string
}

interface AdvancedSearchProps {
  onSearch: (query: string, filters: SearchFilter[]) => void
  placeholder?: string
  fields?: Array<{ label: string; value: string; type: "text" | "number" | "date" }>
}

export function AdvancedSearch({ onSearch, placeholder = "Search...", fields = [] }: AdvancedSearchProps) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<SearchFilter[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [newFilter, setNewFilter] = useState<Partial<SearchFilter>>({
    field: fields[0]?.value || "",
    operator: "contains",
  })

  const handleSearch = () => {
    onSearch(query, filters)
  }

  const addFilter = () => {
    if (newFilter.field && newFilter.value) {
      setFilters([...filters, newFilter as SearchFilter])
      setNewFilter({ field: fields[0]?.value || "", operator: "contains" })
    }
  }

  const removeFilter = (index: number) => {
    setFilters(filters.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-10"
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
        </div>
        <Button onClick={handleSearch}>Search</Button>
        {fields.length > 0 && (
          <Button
            variant={showFilters ? "default" : "outline"}
            onClick={() => setShowFilters(!showFilters)}
            className="gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters {filters.length > 0 && `(${filters.length})`}
          </Button>
        )}
      </div>

      {showFilters && fields.length > 0 && (
        <div className="p-4 bg-secondary rounded-lg space-y-3">
          <div className="space-y-2">
            <label className="text-sm font-medium">Add Filter</label>
            <div className="flex gap-2">
              <Select value={newFilter.field} onValueChange={(value) => setNewFilter({ ...newFilter, field: value })}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {fields.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={newFilter.operator}
                onValueChange={(value: any) => setNewFilter({ ...newFilter, operator: value })}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contains">Contains</SelectItem>
                  <SelectItem value="equals">Equals</SelectItem>
                  <SelectItem value="startsWith">Starts With</SelectItem>
                  <SelectItem value="endsWith">Ends With</SelectItem>
                  <SelectItem value="greaterThan">Greater Than</SelectItem>
                  <SelectItem value="lessThan">Less Than</SelectItem>
                </SelectContent>
              </Select>

              <Input
                placeholder="Value"
                value={newFilter.value || ""}
                onChange={(e) => setNewFilter({ ...newFilter, value: e.target.value })}
                className="flex-1"
              />

              <Button onClick={addFilter} size="sm">
                Add
              </Button>
            </div>
          </div>

          {filters.length > 0 && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Active Filters</label>
              <div className="flex flex-wrap gap-2">
                {filters.map((filter, idx) => {
                  const fieldLabel = fields.find((f) => f.value === filter.field)?.label || filter.field
                  return (
                    <div
                      key={idx}
                      className="flex items-center gap-2 bg-background px-3 py-1 rounded-full text-sm border"
                    >
                      <span>{fieldLabel}</span>
                      <span className="text-muted-foreground">{filter.operator}</span>
                      <span className="font-medium">{filter.value}</span>
                      <button
                        onClick={() => removeFilter(idx)}
                        className="ml-2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
