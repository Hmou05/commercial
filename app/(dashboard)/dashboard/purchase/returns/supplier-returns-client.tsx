"use client"

import { useState } from "react"
import type { PurchaseReturn } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Plus, FileText, CheckCircle, XCircle } from "lucide-react"
import Link from "next/link"
import { formatDate } from "@/lib/date-utils"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface SupplierReturnsClientProps {
  returns: PurchaseReturn[]
  suppliers: { id: string; name: string }[]
}

export default function SupplierReturnsClient({ returns, suppliers }: SupplierReturnsClientProps) {
  const [filter, setFilter] = useState<string>("all")

  const filteredReturns = returns.filter((ret) => {
    if (filter === "all") return true
    return ret.status === filter.toLowerCase()
  })

  const getStatusBadge = (status?: string) => {
    const statusColors = {
      draft: "bg-gray-500",
      validated: "bg-green-500",
    }
    return (
      <Badge className={statusColors[status as keyof typeof statusColors] || "bg-gray-500"}>
        {(status || "draft").toUpperCase()}
      </Badge>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")} size="sm">
            All
          </Button>
          <Button variant={filter === "draft" ? "default" : "outline"} onClick={() => setFilter("draft")} size="sm">
            Draft
          </Button>
          <Button
            variant={filter === "validated" ? "default" : "outline"}
            onClick={() => setFilter("validated")}
            size="sm"
          >
            Validated
          </Button>
        </div>

        <Link href="/dashboard/purchase/returns/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Return
          </Button>
        </Link>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Return #</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredReturns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No returns found
                </TableCell>
              </TableRow>
            ) : (
              filteredReturns.map((ret) => (
                <TableRow key={ret.id}>
                  <TableCell className="font-medium">{ret.return_number}</TableCell>
                  <TableCell>{ret.supplier_name}</TableCell>
                  <TableCell>{ret.total_ttc.toFixed(2)} MAD</TableCell>
                  <TableCell>{getStatusBadge(ret.status)}</TableCell>
                  <TableCell>{formatDate(ret.created_at)}</TableCell>
                  <TableCell>
                    <Link href={`/dashboard/purchase/returns/${ret.id}`}>
                      <Button variant="ghost" size="sm">
                        <FileText className="h-4 w-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
