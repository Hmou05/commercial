"use client"

import * as React from "react"
import { format, subMonths } from "date-fns"
import { fr } from "date-fns/locale"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

interface MonthYearPickerProps {
  value: string | undefined
  onChange: (value: string | undefined) => void
  placeholder?: string
  monthsCount?: number
}

export function MonthYearPicker({
  value,
  onChange,
  placeholder = "Sélectionner un mois",
  monthsCount = 36
}: MonthYearPickerProps) {
  // Generate last N months
  const options = React.useMemo(() => {
    const opts = []
    const today = new Date()
    for (let i = 0; i < monthsCount; i++) {
      const d = subMonths(today, i)
      // value is YYYY-MM
      const val = format(d, "yyyy-MM")
      // label is e.g. "Janvier 2024"
      const label = format(d, "MMMM yyyy", { locale: fr })
      // capitalize first letter
      opts.push({
        value: val,
        label: label.charAt(0).toUpperCase() + label.slice(1)
      })
    }
    return opts
  }, [monthsCount])

  return (
    <div className="relative flex items-center">
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-[200px] h-9 bg-background/50 border-muted-foreground/20 rounded-lg">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {value && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onChange(undefined)}
          className="absolute right-8 h-6 w-6 rounded-full hover:bg-muted"
        >
          <X className="h-3 w-3" />
        </Button>
      )}
    </div>
  )
}
