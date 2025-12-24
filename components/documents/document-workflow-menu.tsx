"use client"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { FileText, ArrowRight } from "lucide-react"

interface DocumentWorkflowMenuProps {
  documentType: "QUOTE" | "DELIVERY_NOTE" | "ORDER_NOTE" | "INVOICE"
  onConvertClick: (targetType: string) => void
}

export function DocumentWorkflowMenu({ documentType, onConvertClick }: DocumentWorkflowMenuProps) {
  const workflows: Record<string, string[]> = {
    QUOTE: ["DELIVERY_NOTE"],
    DELIVERY_NOTE: ["INVOICE"],
    ORDER_NOTE: ["DELIVERY_NOTE"],
    INVOICE: [],
  }

  const availableTargets = workflows[documentType] || []

  if (availableTargets.length === 0) {
    return null
  }

  const getLabel = (type: string) => {
    const labels: Record<string, string> = {
      QUOTE: "Quote",
      DELIVERY_NOTE: "Delivery Note",
      INVOICE: "Invoice",
      ORDER_NOTE: "Order Note",
    }
    return labels[type] || type
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <ArrowRight className="mr-2 h-4 w-4" />
          Document Workflow
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Convert to</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {availableTargets.map((target) => (
          <DropdownMenuItem key={target} onClick={() => onConvertClick(target)}>
            <FileText className="mr-2 h-4 w-4" />
            {getLabel(target)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
