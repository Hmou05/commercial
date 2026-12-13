"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PackageX } from "lucide-react"
import Link from "next/link"

export function LowStockList({ products }: { products: any[] }) {
  return (
    <Card className="border-none shadow-sm bg-card border border-border shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <PackageX className="h-4 w-4 text-red-500" />
          <CardTitle className="text-sm font-bold">Stock Faible</CardTitle>
        </div>
        <Link href="/dashboard/inventory" className="text-xs text-primary font-medium hover:underline">
          Voir tout
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {products.length === 0 ? (
          <p className="text-xs text-muted-foreground px-6 pb-4">Aucun produit en stock faible</p>
        ) : (
          <div className="divide-y divide-border/40">
            {products.map((p) => {
              const stock = Number(p.total_stock)
              const alert = Number(p.stock_alert)
              const deficit = alert - stock
              return (
                <Link
                  key={p.id}
                  href={`/dashboard/products`}
                  className="flex items-center justify-between px-6 py-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium truncate">{p.name}</span>
                    <span className="text-xs text-muted-foreground">
                      Seuil: {alert} — Déficit: {deficit}
                    </span>
                  </div>
                  <Badge
                    variant={stock === 0 ? "destructive" : "secondary"}
                    className="text-xs font-mono"
                  >
                    {stock}
                  </Badge>
                </Link>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
