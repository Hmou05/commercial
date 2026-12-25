"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ProductSearch } from "./product-search"
import type { Product } from "@/lib/types"
import type { LineItem } from "@/hooks/use-line-items"
import { formatProductCode } from "./document-line-items"

export interface LineItemsTableProps {
  products: (Product & { tax_rate?: number })[]
  lines: LineItem[]
  totalAmount: number
  onAddLine: () => void
  onUpdateLine: (id: number, updates: Partial<LineItem>) => void
  onSelectProduct: (lineId: number, productId: any) => void
  onRemoveLine: (id: number) => void
  onMoveLine: (index: number, direction: "up" | "down") => void
  taxRate?: number
  emptyMessage?: string
  currency?: string
  disabled?: boolean
  isSales?: boolean
  customerPrices?: Record<string, number>
  headerActions?: React.ReactNode
  // Forms showing their own HT/TVA/TTC breakdown card below the table set
  // this to false so the total is not printed twice.
  showTotalFooter?: boolean
}

export function LineItemsTable({
  products,
  lines,
  totalAmount,
  onAddLine,
  onUpdateLine,
  onSelectProduct,
  onRemoveLine,
  onMoveLine,
  emptyMessage = "No items added",
  currency = "",
  disabled = false,
  isSales = false,
  customerPrices,
  headerActions,
  showTotalFooter = true,
}: LineItemsTableProps) {
  const columnCount = 9

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Articles</CardTitle>
        <div className="flex items-center gap-2">
          {headerActions}
          <Button type="button" variant="outline" size="sm" onClick={onAddLine} disabled={disabled}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une ligne
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">#</TableHead>
              <TableHead className="w-[80px]">Code</TableHead>
              <TableHead className="w-[300px]">Article</TableHead>
              <TableHead className="w-[80px]">Qté</TableHead>
              <TableHead className="w-[100px]">Prix HT</TableHead>
              <TableHead className="w-[100px]">Prix TTC</TableHead>
              <TableHead className="w-[110px] text-right">Montant TTC</TableHead>
              <TableHead className="w-[100px] text-right">TVA</TableHead>
              <TableHead className="w-[100px]"></TableHead>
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
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {formatProductCode(line.product_id || null)}
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[300px]">
                      <ProductSearch
                        products={products}
                        value={line.product_id}
                        onSelect={(v) => onSelectProduct(line.id, v)}
                        disabled={disabled}
                        customerPrices={customerPrices}
                      />
                    </div>
                    {line.product_id && products.find(p => p.id === line.product_id)?.stock !== undefined && (
                      <div className="mt-1 text-[11px] text-muted-foreground">
                        Stock actuel: {products.find(p => p.id === line.product_id)?.stock}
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
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => onMoveLine(index, "up")}
                        disabled={disabled || index === 0}
                        aria-label="Monter"
                        title="Monter"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => onMoveLine(index, "down")}
                        disabled={disabled || index === lines.length - 1}
                        aria-label="Descendre"
                        title="Descendre"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => onRemoveLine(line.id)}
                        disabled={disabled}
                        aria-label="Supprimer"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {showTotalFooter && (
          <div className="mt-4 flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-lg font-semibold">
                <span>Total :</span>
                <span>
                  {totalAmount.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  {currency ? ` ${currency}` : ""}
                </span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
