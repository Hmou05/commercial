"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ArrowUpDown } from "lucide-react"
import { StockAdjustmentForm } from "./stock-adjustment-form"

interface StockItem {
  id: number
  product_id: number
  product_name: string
  warehouse_id: number
  warehouse_name: string
  qty: number
  stock_alert: number
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"
}

interface StockTableProps {
  stocks: StockItem[]
}

export function StockTable({ stocks }: StockTableProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedStock, setSelectedStock] = useState<StockItem | null>(null)

  const columns: ColumnDef<StockItem>[] = [
    {
      accessorKey: "product_name",
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="-ml-4">
          Article
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-medium">{row.getValue("product_name")}</span>,
    },
    {
      accessorKey: "warehouse_name",
      header: "Entrepôt",
    },
    {
      accessorKey: "qty",
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="-ml-4">
          Quantité
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const qty = row.getValue("qty") as number
        return <span className="font-mono">{qty}</span>
      },
    },
    {
      accessorKey: "stock_alert",
      header: "Alerte Stock",
      cell: ({ row }) => {
        const qty = row.getValue("stock_alert") as number
        return <span className="font-mono text-muted-foreground">{qty}</span>
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        return (
          <Badge
            variant={status === "IN_STOCK" ? "secondary" : status === "LOW_STOCK" ? "outline" : "destructive"}
            className={
              status === "IN_STOCK"
                ? "bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400"
                : status === "LOW_STOCK"
                  ? "bg-orange-100 text-orange-800 hover:bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400"
                  : ""
            }
          >
            {status === "IN_STOCK" ? "En Stock" : status === "LOW_STOCK" ? "Stock Faible" : "Rupture"}
          </Badge>
        )
      },
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const stock = row.original
        return (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedStock(stock)
              setDialogOpen(true)
            }}
          >
            Ajuster
          </Button>
        )
      },
    },
  ]

  return (
    <div className="space-y-4">
      <DataTable columns={columns} data={stocks} searchKey="product_name" searchPlaceholder="Rechercher des produits..." />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajuster le Stock</DialogTitle>
          </DialogHeader>
          {selectedStock && (
            <StockAdjustmentForm
              stock={selectedStock}
              onSuccess={() => {
                setDialogOpen(false)
                setSelectedStock(null)
                router.refresh()
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
