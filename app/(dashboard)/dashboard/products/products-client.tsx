"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Card, CardContent } from "@/components/ui/card"
import { MoreHorizontal, Plus, Pencil, Trash2, ArrowUpDown } from "lucide-react"
import { toast } from "sonner"
import type { Product, Tax } from "@/lib/types"
import { ProductForm } from "./product-form"
import { ServiceForm } from "./service-form"
import { deleteProduct } from "./actions"
import { ExportButton } from "@/components/export/export-button"


interface ProductsClientProps {
  products: Product[]
  inactiveProducts?: Product[]
  taxes: Tax[]
  categories: Array<{ id: string; name: string }>
}

export function ProductsClient({ products, taxes, categories }: ProductsClientProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: "name",
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="-ml-4">
          Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-medium">{row.getValue("name")}</span>,
    },
    {
      accessorKey: "category_name",
      header: "Category",
      cell: ({ row }) => {
        const category = row.getValue("category_name")
        return category ? <Badge variant="outline">{category as string}</Badge> : "—"
      },
    },
    {
      accessorKey: "buy_price_ttc",
      header: "Buy Price",
      cell: ({ row }) => {
        const price = Number.parseFloat(row.getValue("buy_price_ttc"))
        return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MAD" }).format(price)
      },
    },
    {
      accessorKey: "sell_price",
      header: "Sell Price",
      cell: ({ row }) => {
        const price = Number.parseFloat(row.getValue("sell_price"))
        return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MAD" }).format(price)
      },
    },
    {
      id: "margin",
      header: "Margin",
      cell: ({ row }) => {
        const sellPrice = Number.parseFloat(row.getValue("sell_price"))
        const buyPrice = row.original.buy_price_ttc
        const margin = sellPrice - buyPrice
        const marginPercentage = buyPrice > 0 ? (margin / buyPrice) * 100 : 0

        return (
          <div className="flex flex-col">
            <span className={margin >= 0 ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
              {new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MAD" }).format(margin)}
            </span>
            <span className="text-xs text-muted-foreground">
              {marginPercentage.toFixed(1)}%
            </span>
          </div>
        )
      },
    },
    {
      accessorKey: "tax_rate",
      header: "TVA",
      cell: ({ row }) => {
        const product = row.original
        return <Badge variant="secondary">{product.tax_rate}%</Badge>
      },
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const product = row.original
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setSelectedProduct(product)
                  setDialogOpen(true)
                }}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => {
                  setSelectedProduct(product)
                  setDeleteDialogOpen(true)
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  async function handleDelete() {
    if (!selectedProduct) return

    const result = await deleteProduct(selectedProduct.id)
    if (result.success) {
      toast.success("Product deleted successfully")
      router.refresh()
    } else {
      toast.error(result.error || "Failed to delete product")
    }
    setDeleteDialogOpen(false)
    setSelectedProduct(null)
  }

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Catalogue Articles</h1>
          <p className="text-muted-foreground text-sm">Gérez l'ensemble de vos produits et services</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportButton data={products} filename="products" dateFields={["created_at", "updated_at"]} />
          <Button
            onClick={() => {
              setSelectedProduct(null)
              setDialogOpen(true)
            }}
            className="rounded-xl shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            Nouveau Produit / Service
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm bg-card/50 backdrop-blur-sm">
        <CardContent className="pt-6">
          <DataTable
            columns={columns}
            data={products}
            searchKey="name"
            searchPlaceholder="Rechercher un article..."
          />
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl rounded-3xl border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {selectedProduct ? `Modifier ${selectedProduct.category_name === "Service" ? "le Service" : "l'Article"}` : "Nouvel Article / Service"}
            </DialogTitle>
          </DialogHeader>

          {!selectedProduct || selectedProduct.category_name !== "Service" ? (
            <ProductForm
              product={selectedProduct}
              taxes={taxes}
              categories={categories}
              onSuccess={() => {
                setDialogOpen(false)
                setSelectedProduct(null)
                router.refresh()
              }}
            />
          ) : (
            <ServiceForm
              service={selectedProduct}
              taxes={taxes}
              categories={categories}
              onSuccess={() => {
                setDialogOpen(false)
                setSelectedProduct(null)
                router.refresh()
              }}
            />
          )}

        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{selectedProduct?.name}&quot;?
              It will be moved to inactive products.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
