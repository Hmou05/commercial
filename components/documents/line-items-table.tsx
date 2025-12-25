"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ProductSearch } from "./product-search"
import type { Product } from "@/lib/types"
import type { LineItem } from "@/hooks/use-line-items"

export interface LineItemsTableProps {
  products: (Product & { tax_rate?: number })[]
  lines: LineItem[]
  totalAmount: number
  onAddLine: () => void
  onUpdateLine: (id: string, updates: Partial<LineItem>) => void
  onSelectProduct: (lineId: string, productId: string) => void
  onRemoveLine: (id: string) => void
  taxRate?: number
  emptyMessage?: string
  currency?: string
  disabled?: boolean
  isSales?: boolean
}

export function LineItemsTable({
  products,
  lines,
  totalAmount,
  onAddLine,
  onUpdateLine,
  onSelectProduct,
  onRemoveLine,
  taxRate = 0,
  emptyMessage = "No items added",
  currency = "MAD",
  disabled = false,
  isSales = false,
}: LineItemsTableProps) {
  const columnCount = 8

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Line Items</CardTitle>
        <Button type="button" variant="outline" size="sm" onClick={onAddLine} disabled={disabled}>
          <Plus className="mr-2 h-4 w-4" />
          Add Line
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">#</TableHead>
              <TableHead className="w-[300px]">Product</TableHead>
              <TableHead className="w-[80px]">Qty</TableHead>
              <TableHead className="w-[100px]">Price HT</TableHead>
              <TableHead className="w-[100px]">Price TTC</TableHead>
              <TableHead className="w-[100px] text-right">Total</TableHead>
              <TableHead className="w-[100px] text-right">Tax Rate</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnCount} className="text-center text-muted-foreground">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              lines.map((line, index) => (
                <TableRow key={line.id}>
                  <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                  <TableCell>
                    <div className="max-w-[300px]">
                      <ProductSearch
                        products={products}
                        value={line.product_id}
                        onSelect={(v) => onSelectProduct(line.id, v)}
                        disabled={disabled}
                      />
                    </div>
                    {line.product_id && products.find(p => p.id === line.product_id)?.stock !== undefined && (
                      <div className="mt-1 text-[10px] text-muted-foreground">
                        Current Stock: {products.find(p => p.id === line.product_id)?.stock}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      max={isSales && line.product_id ? (products.find(p => p.id === line.product_id)?.stock || 0) : undefined}
                      value={line.qte}
                      onChange={(e) => {
                        const val = Number.parseInt(e.target.value) || 0
                        const max = isSales && line.product_id ? (products.find(p => p.id === line.product_id)?.stock || 0) : Infinity
                        onUpdateLine(line.id, { qte: Math.min(Math.max(0, val), max) })
                      }}
                      className="w-full"
                      disabled={disabled}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={line.price}
                      onChange={(e) => onUpdateLine(line.id, { price: Number.parseFloat(e.target.value) || 0 })}
                      className="w-full"
                      disabled={disabled}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={(line.price * (1 + (line.tax_rate || 0) / 100)).toFixed(2)}
                      onChange={(e) => {
                        const ttc = Number.parseFloat(e.target.value) || 0
                        const ht = ttc / (1 + (line.tax_rate || 0) / 100)
                        onUpdateLine(line.id, { price: ht })
                      }}
                      className="w-full"
                      disabled={disabled}
                    />
                  </TableCell>
                  <TableCell className="font-mono font-medium text-right">{line.total_amount.toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline">{line.tax_rate || 0}%</Badge>
                  </TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="icon" onClick={() => onRemoveLine(line.id)} disabled={disabled}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <div className="mt-4 flex justify-end">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-lg font-semibold">
              <span>Total:</span>
              <span>{totalAmount.toLocaleString("en-US", { style: "currency", currency })}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
