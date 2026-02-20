"use client"

import { useState, useEffect } from "react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MoreHorizontal, Plus, Pencil, Trash2, ArrowUpDown, Package, Wrench, Box as BoxIcon } from "lucide-react"
import { toast } from "sonner"
import type { Product, Warehouse, Tax, ProductComponent, Category, Box } from "@/lib/types"
import { ProductForm } from "./product-form"
import { ServiceForm } from "./service-form"
import { KitForm } from "./kit-form"
import { BoxForm } from "./boxes/box-form"
import { deleteProduct, getKitComponents } from "./actions"
import { deleteBox } from "./boxes/actions"
import { undoDelete } from "@/lib/undo-actions"
import { adjustStock } from "../inventory/actions"
import { useHeader } from "@/app/providers/header-context"
import { ExportButton } from "@/components/export/export-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useSettings, useAutoRefresh } from "@/app/providers/settings-context"

type FormType = "product" | "service" | "kit" | "box" | null

interface ProductsClientProps {
  products: Product[]
  boxes: Box[]
  inactiveProducts?: Product[]
  taxes: Tax[]
  categories: Array<{ id: number; name: string }>
  warehouses: Warehouse[]
}

export function ProductsClient({ products, boxes, taxes, categories, warehouses }: ProductsClientProps) {
  const { setHeader } = useHeader()
  useAutoRefresh()
  const router = useRouter()

  useEffect(() => {
    setHeader("Catalogue Articles", "Gérez l'ensemble de vos produits, services et kits")
  }, [setHeader])

  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [stockDialogOpen, setStockDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [selectedBox, setSelectedBox] = useState<Box | null>(null)
  const [formType, setFormType] = useState<FormType>(null)
  const [kitComponents, setKitComponents] = useState<ProductComponent[]>([])

  // Stock adjustment state
  const [stockLoading, setStockLoading] = useState(false)
  const [adjustmentType, setAdjustmentType] = useState<"add" | "remove">("add")
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("")
  const [adjustmentQuantity, setAdjustmentQuantity] = useState<string>("0")

  // Load kit components when editing a kit
  useEffect(() => {
    async function loadKitComponents() {
      if (selectedProduct && selectedProduct.product_type === "composed") {
        const components = await getKitComponents(selectedProduct.id)
        setKitComponents(components)
      } else {
        setKitComponents([])
      }
    }
    loadKitComponents()
  }, [selectedProduct])

  function openNewForm(type: FormType) {
    setSelectedProduct(null)
    setFormType(type)
    setDialogOpen(true)
  }

  function openEditForm(product: Product) {
    setSelectedProduct(product)
    // Determine form type based on product_type
    if (product.product_type === "composed") {
      setFormType("kit")
    } else if (product.product_type === "service") {
      setFormType("service")
    } else {
      setFormType("product")
    }
    setDialogOpen(true)
  }

  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: "name",
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="-ml-4">
          Nom
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-medium text-foreground">{row.getValue("name")}</span>,
    },
    {
      accessorKey: "category_name",
      header: "Catégorie",
      cell: ({ row }) => {
        const category = row.getValue("category_name")
        return category ? <Badge variant="outline" className="rounded-lg">{category as string}</Badge> : "—"
      },
    },
    {
      accessorKey: "buy_price_ttc",
      header: "Prix d'Achat",
      cell: ({ row }) => {
        const product = row.original
        // Services don't have buy price
        if (product.product_type === "service") return "—"
        const price = Number.parseFloat(row.getValue("buy_price_ttc"));
        return price ? new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MAD" }).format(price) : "—"
      },
    },
    {
      accessorKey: "sell_price",
      header: "Prix de Vente",
      cell: ({ row }) => {
        const price = Number.parseFloat(row.getValue("sell_price"))
        return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MAD" }).format(price)
      },
    },
    {
      id: "margin",
      header: "Marge",
      cell: ({ row }) => {
        const product = row.original
        // Services don't have margin
        if (product.product_type === "service") return "—"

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
      accessorKey: "total_stock",
      header: "Stock",
      cell: ({ row }) => {
        const product = row.original
        if (product.product_type === "service") return "—"

        const stock = Number(row.getValue("total_stock") || 0)
        const alert = product.stock_alert || 0

        let variant: "default" | "destructive" | "outline" | "secondary" = "default"
        if (stock <= 0) variant = "destructive"
        else if (stock <= alert) variant = "secondary"

        return (
          <Badge variant={variant} className="font-mono">
            {stock}
          </Badge>
        )
      },
    },
    {
      id: "box_stock",
      header: "Stock (Colis)",
      cell: ({ row }) => {
        const product = row.original
        if (product.product_type === "service" || !product.units_per_box || product.units_per_box <= 1) return "—"

        const stock = Number(row.original.total_stock || 0)
        const boxes = Math.floor(stock / product.units_per_box)

        return (
          <Badge variant="outline" className="font-mono bg-blue-50 text-blue-700 border-blue-200">
            {boxes}
          </Badge>
        )
      },
    },
    {
      accessorKey: "units_per_box",
      header: "Colisage",
      cell: ({ row }) => {
        const val = row.getValue("units_per_box")
        if (!val || Number(val) <= 1) return "—"
        return <span className="text-xs text-muted-foreground font-mono">1/{Number(val)}</span>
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
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const product = row.original
        return (
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              onClick={() => openEditForm(product)}
              title="Modifier"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            {product.product_type !== "service" && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                onClick={() => {
                  setSelectedProduct(product)
                  setStockDialogOpen(true)
                  setSelectedWarehouseId(warehouses[0]?.id.toString() || "")
                  setAdjustmentQuantity("0")
                }}
                title="Ajuster Stock"
              >
                <ArrowUpDown className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => {
                setSelectedProduct(product)
                setDeleteDialogOpen(true)
              }}
              title="Supprimer"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      },
    },
  ]

  const boxColumns: ColumnDef<Box>[] = [
    {
      accessorKey: "simple_product_name",
      header: "Article Simple",
      cell: ({ row }) => <span className="font-medium">{row.getValue("simple_product_name")}</span>,
    },
    {
      accessorKey: "quantity",
      header: "Qté / Boîte",
      cell: ({ row }) => <span className="font-mono">{row.getValue("quantity")}</span>,
    },
    {
      accessorKey: "box_product_name",
      header: "Nom de l'Article Boîte",
      cell: ({ row }) => <span className="text-muted-foreground italic">{row.getValue("box_product_name")}</span>,
    },
    {
      accessorKey: "box_price",
      header: "Prix Boîte",
      cell: ({ row }) => {
        const price = Number.parseFloat(row.getValue("box_price") || "0")
        return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MAD" }).format(price)
      },
    },
    {
      accessorKey: "total_stock",
      header: "Stock (Colis)",
      cell: ({ row }) => {
        const stock = Number(row.getValue("total_stock") || 0)
        return (
          <Badge variant={stock > 0 ? "outline" : "destructive"} className="font-mono">
            {stock}
          </Badge>
        )
      },
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const box = row.original
        return (
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              onClick={() => {
                setSelectedBox(box)
                setFormType("box")
                setDialogOpen(true)
              }}
              title="Modifier"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={async () => {
                if (confirm("Voulez-vous vraiment supprimer cette boîte ?")) {
                  const result = await deleteBox(box.id)
                  if (result.success) {
                    toast.success("Boîte supprimée")
                    router.refresh()
                  } else {
                    toast.error(result.error)
                  }
                }
              }}
              title="Supprimer"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      },
    },
  ]

  async function handleDelete() {
    if (!selectedProduct) return

    const result = await deleteProduct(selectedProduct.id)
    if (result.success) {
      const { id, tableName } = result as { id: number, tableName: string }
      toast.success("Article supprimé", {
        action: {
          label: "Annuler",
          onClick: async () => {
            const undoResult = await undoDelete(tableName, id)
            if (undoResult.success) {
              toast.success("Article restauré")
              router.refresh()
            } else {
              toast.error(undoResult.error || "Échec de la restauration")
            }
          }
        },
        duration: 5000
      })
      router.refresh()
    } else {
      toast.error(result.error || "Erreur lors de la suppression")
    }
    setDeleteDialogOpen(false)
    setSelectedProduct(null)
  }

  function handleFormSuccess() {
    setDialogOpen(false)
    setSelectedProduct(null)
    setFormType(null)
    router.refresh()
  }

  function getDialogTitle() {
    if (selectedProduct) {
      switch (formType) {
        case "kit": return "Modifier le Kit"
        case "service": return "Modifier le Service"
        default: return "Modifier l'Article"
      }
    }
    switch (formType) {
      case "kit": return "Nouveau Kit"
      case "service": return "Nouveau Service"
      default: return "Nouveau Produit"
    }
  }

  // Filter simple products for kit component selection (exclude services and kits)
  const simpleProducts = products.filter(p => p.product_type === "simple")

  async function handleStockAdjust() {
    if (!selectedProduct || !selectedWarehouseId) return
    setStockLoading(true)

    const result = await adjustStock({
      productId: Number(selectedProduct.id),
      warehouseId: Number(selectedWarehouseId),
      quantity: Number(adjustmentQuantity),
      reason: adjustmentType === "add" ? "in" : "out",
      source: "manual",
    })

    if (result.success) {
      toast.success("Stock ajusté avec succès")
      setStockDialogOpen(false)
      router.refresh()
    } else {
      toast.error(result.error || "Erreur lors de l'ajustement")
    }
    setStockLoading(false)
  }

  return (
    <>
      <Tabs defaultValue="products" className="w-full">
        <TabsList className="mb-6 h-10 w-fit">
          <TabsTrigger value="products">Produits</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="kits">Kits</TabsTrigger>
          <TabsTrigger value="boxes">Boîtes</TabsTrigger>
        </TabsList>

        <TabsContent value="products">
          <Card className="border-none shadow-sm bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <DataTable
                columns={columns.filter((c: any) => c.id !== "installation_cost")}
                data={products.filter(p => !p.product_type || p.product_type === "simple")}
                searchKey="name"
                searchPlaceholder="Rechercher un produit..."
              >
                <Button onClick={() => openNewForm("product")} className="rounded-xl shadow-sm h-9">
                  <Plus className="mr-2 h-4 w-4" />
                  Nouveau Produit
                </Button>
                <ExportButton data={products.filter(p => !p.product_type || p.product_type === "simple")} filename="products_simple" dateFields={["created_at", "updated_at"]} />
              </DataTable>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="services">
          <Card className="border-none shadow-sm bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <DataTable
                columns={columns.filter((c: any) => c.id !== "stock" && c.id !== "category_name")}
                data={products.filter(p => p.product_type === "service")}
                searchKey="name"
                searchPlaceholder="Rechercher un service..."
              >
                <Button onClick={() => openNewForm("service")} className="rounded-xl shadow-sm h-9">
                  <Plus className="mr-2 h-4 w-4" />
                  Nouveau Service
                </Button>
                <ExportButton data={products.filter(p => p.product_type === "service")} filename="services" dateFields={["created_at", "updated_at"]} />
              </DataTable>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kits">
          <Card className="border-none shadow-sm bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <DataTable
                columns={columns.filter((c: any) => c.accessorKey !== "category_name")}
                data={products.filter(p => p.product_type === "composed")}
                searchKey="name"
                searchPlaceholder="Rechercher un kit..."
              >
                <Button onClick={() => openNewForm("kit")} className="rounded-xl shadow-sm h-9">
                  <Plus className="mr-2 h-4 w-4" />
                  Nouveau Kit
                </Button>
                <ExportButton data={products.filter(p => p.product_type === "composed")} filename="kits" dateFields={["created_at", "updated_at"]} />
              </DataTable>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="boxes">
          <Card className="border-none shadow-sm bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <DataTable
                columns={boxColumns}
                data={boxes}
                searchKey="simple_product_name"
                searchPlaceholder="Rechercher une boîte..."
              >
                <Button onClick={() => {
                  setSelectedBox(null)
                  setFormType("box")
                  setDialogOpen(true)
                }} className="rounded-xl shadow-sm h-9">
                  <Plus className="mr-2 h-4 w-4" />
                  Nouvelle Boîte
                </Button>
                <ExportButton data={boxes} filename="boxes" dateFields={["created_at", "updated_at"]} />
              </DataTable>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className={`rounded-3xl border-none shadow-2xl p-0 overflow-hidden ${formType === "kit" ? "max-w-4xl h-[auto] max-h-[95vh]" : "max-w-2xl"}`}>
          <div className={`p-6 ${formType === "kit" ? "overflow-y-auto max-h-[95vh]" : ""}`}>
            <DialogHeader className="mb-4">
              <DialogTitle className="text-xl font-bold">
                {(() => {
                  if (formType === "box") return selectedBox ? "Modifier la Boîte" : "Nouvelle Boîte"
                  return getDialogTitle()
                })()}
              </DialogTitle>
            </DialogHeader>

            {formType === "box" && (
              <BoxForm
                box={selectedBox}
                products={simpleProducts}
                onSuccess={handleFormSuccess}
              />
            )}

            {formType === "product" && (
              <ProductForm
                product={selectedProduct}
                taxes={taxes}
                categories={categories}
                onSuccess={handleFormSuccess}
              />
            )}

            {formType === "service" && (
              <ServiceForm
                service={selectedProduct}
                taxes={taxes}
                categories={categories}
                onSuccess={handleFormSuccess}
              />
            )}

            {formType === "kit" && (
              <KitForm
                kit={selectedProduct}
                kitComponents={kitComponents}
                taxes={taxes}
                categories={categories}
                products={simpleProducts}
                onSuccess={handleFormSuccess}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">Confirmation de suppression</AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-foreground/70">
              Voulez-vous vraiment supprimer l'article <span className="font-bold text-foreground">"{selectedProduct?.name}"</span> ?
              Cette action supprimera également son historique de stock mais ne peut pas être effectuée si l'article est utilisé dans des documents actifs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 pt-4">
            <AlertDialogCancel className="rounded-2xl border-none bg-muted hover:bg-muted/80 font-bold uppercase tracking-widest h-12">
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="rounded-2xl bg-destructive text-destructive-foreground hover:bg-destructive/90 font-bold uppercase tracking-widest h-12 shadow-lg shadow-destructive/20"
            >
              Supprimer l'article
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={stockDialogOpen} onOpenChange={setStockDialogOpen}>
        <DialogContent className="rounded-3xl border-none shadow-2xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Ajuster le Stock</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="rounded-2xl bg-muted/50 p-4 border border-border/50">
              <p className="font-bold text-foreground">{selectedProduct?.name}</p>
              <p className="text-secondary-foreground/60 text-sm mt-1">Stock Total Actuel: <span className="font-mono font-bold text-primary">{selectedProduct?.total_stock || 0}</span></p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest opacity-70">Entrepôt</Label>
                <Select value={selectedWarehouseId} onValueChange={setSelectedWarehouseId}>
                  <SelectTrigger className="h-12 rounded-2xl border-none bg-white/50 shadow-sm">
                    <SelectValue placeholder="Choisir un entrepôt" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-none shadow-2xl">
                    {warehouses.map((w) => (
                      <SelectItem key={w.id} value={w.id.toString()} className="rounded-xl">
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest opacity-70">Type d&apos;ajustement</Label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-muted/30 rounded-2xl border border-border/20">
                  <Button
                    type="button"
                    variant={adjustmentType === "add" ? "default" : "ghost"}
                    className={`h-10 rounded-xl text-xs font-black uppercase transition-all ${adjustmentType === "add" ? "shadow-lg shadow-primary/20" : "hover:bg-white/50"}`}
                    onClick={() => setAdjustmentType("add")}
                  >
                    Ajouter (+)
                  </Button>
                  <Button
                    type="button"
                    variant={adjustmentType === "remove" ? "default" : "ghost"}
                    className={`h-10 rounded-xl text-xs font-black uppercase transition-all ${adjustmentType === "remove" ? "shadow-lg shadow-primary/20" : "hover:bg-white/50"}`}
                    onClick={() => setAdjustmentType("remove")}
                  >
                    Retirer (-)
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest opacity-70">Quantité</Label>
                <Input
                  type="number"
                  step="0.001"
                  min="0"
                  value={adjustmentQuantity}
                  onChange={(e) => setAdjustmentQuantity(e.target.value)}
                  placeholder="0.000"
                  className="h-12 rounded-2xl border-none bg-white/50 shadow-sm font-mono text-center text-lg"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="ghost" onClick={() => setStockDialogOpen(false)} className="flex-1 h-12 rounded-2xl font-bold uppercase tracking-widest">
                Annuler
              </Button>
              <Button
                onClick={handleStockAdjust}
                className="flex-1 h-12 rounded-2xl font-bold uppercase tracking-widest shadow-lg shadow-primary/25"
                disabled={stockLoading || !selectedWarehouseId || Number(adjustmentQuantity) <= 0}
              >
                {stockLoading ? "Ajustement..." : "Confirmer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
