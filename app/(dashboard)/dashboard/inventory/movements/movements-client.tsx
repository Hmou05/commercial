"use client"

import { useCallback, useMemo, useRef, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowDown, ArrowLeft, ArrowUp, Package } from "lucide-react"
import { getSupplierMovements, getCustomerMovements } from "./actions"
import { cn } from "@/lib/utils"
import { ProductListPanel } from "./product-list-panel"
import { MovementSection } from "./movement-tables"
import type { CustomerMovement, MovementRow, Product, SupplierMovement } from "./types"

interface MovementsClientProps {
    products: Product[]
}

export function MovementsClient({ products }: MovementsClientProps) {
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
    const [supplierMovements, setSupplierMovements] = useState<SupplierMovement[]>([])
    const [customerMovements, setCustomerMovements] = useState<CustomerMovement[]>([])
    const [loading, setLoading] = useState(false)
    // Mobile (< lg): single visible panel. Detail pane replaces the list when a product is picked.
    const [showMobileDetail, setShowMobileDetail] = useState(false)

    // Guard against out-of-order responses when the user clicks several products quickly
    const requestIdRef = useRef<string | null>(null)

    const handleProductClick = useCallback(async (product: Product) => {
        requestIdRef.current = product.id
        setSelectedProduct(product)
        setShowMobileDetail(true)
        setLoading(true)

        const [suppliers, customers] = await Promise.all([
            getSupplierMovements(product.id),
            getCustomerMovements(product.id)
        ])

        if (requestIdRef.current !== product.id) return
        setSupplierMovements(suppliers)
        setCustomerMovements(customers)
        setLoading(false)
    }, [])

    const supplierRows = useMemo<MovementRow[]>(() =>
        supplierMovements.map((movement) => ({
            id: movement.id,
            date: movement.date,
            name: movement.supplier_name,
            deliveryNoteId: movement.delivery_note_id,
            deliveryNoteNumber: movement.delivery_note_number,
            qty: movement.qty,
            price: movement.price,
            total: movement.total,
        })), [supplierMovements])

    const customerRows = useMemo<MovementRow[]>(() =>
        customerMovements.map((movement) => ({
            id: movement.id,
            date: movement.date,
            name: movement.customer_name,
            deliveryNoteId: movement.delivery_note_id,
            deliveryNoteNumber: movement.delivery_note_number,
            qty: movement.qty,
            price: movement.price,
            total: movement.total,
        })), [customerMovements])

    const supplierTotalUnits = useMemo(
        () => supplierRows.reduce((sum, m) => sum + Number(m.qty), 0),
        [supplierRows]
    )
    const customerTotalUnits = useMemo(
        () => customerRows.reduce((sum, m) => sum + Number(m.qty), 0),
        [customerRows]
    )

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Panel - Product List (hidden on mobile while the detail is open) */}
            <div className={cn("lg:col-span-4", showMobileDetail && "hidden lg:block")}>
                <ProductListPanel
                    products={products}
                    selectedId={selectedProduct?.id ?? null}
                    onSelect={handleProductClick}
                />
            </div>

            {/* Right Panel - Movements Detail (hidden on mobile while the list is shown) */}
            <div className={cn("lg:col-span-8 space-y-6", !showMobileDetail && "hidden lg:block")}>
                {!selectedProduct ? (
                    <Card className="lg:h-[calc(100vh-200px)] flex items-center justify-center min-h-[300px]">
                        <div className="text-center text-muted-foreground">
                            <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>SÃ©lectionnez un produit pour voir les mouvements</p>
                        </div>
                    </Card>
                ) : loading ? (
                    <Card className="h-[calc(100vh-200px)] flex items-center justify-center">
                        <div className="text-center text-muted-foreground">
                            <p>Chargement...</p>
                        </div>
                    </Card>
                ) : (
                    <>
                        {/* Back to list â€” mobile only */}
                        <div className="lg:hidden flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="icon-sm"
                                onClick={() => setShowMobileDetail(false)}
                                aria-label="Retour"
                            >
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                            <p className="text-sm font-medium truncate">{selectedProduct.name}</p>
                        </div>

                        {/* Product Summary with Achats/Ventes tabs */}
                        <Tabs defaultValue="supplier" className="gap-6">
                            <Card>
                                <CardContent>
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                                        <div>
                                            <p className="text-muted-foreground">Stock Actuel</p>
                                            <p className="text-2xl font-bold">{Number(selectedProduct.total_stock).toFixed(0)}</p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">Prix d'Achat (HT)</p>
                                            <p className="text-xl font-semibold text-blue-600">{Number(selectedProduct.buy_price_ht).toFixed(2)} DH</p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">Prix d'Achat (TTC)</p>
                                            <p className="text-xl font-semibold text-blue-500">{Number(selectedProduct.buy_price_ttc).toFixed(2)} DH</p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">Prix de Vente</p>
                                            <p className="text-xl font-semibold text-green-600">{Number(selectedProduct.sell_price).toFixed(2)} DH</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <TabsList className="w-full">
                                <TabsTrigger value="supplier" className="flex-1 gap-2">
                                    <ArrowDown className="h-4 w-4 text-green-600" />
                                    Achats
                                    <Badge variant="outline" className="font-mono">
                                        {supplierTotalUnits.toFixed(0)}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger value="customer" className="flex-1 gap-2">
                                    <ArrowUp className="h-4 w-4 text-red-600" />
                                    Ventes
                                    <Badge variant="outline" className="font-mono">
                                        {customerTotalUnits.toFixed(0)}
                                    </Badge>
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="supplier">
                                <MovementSection
                                    emptyLabel="Aucun mouvement d'achat"
                                    counterpartyLabel="Fournisseur"
                                    priceLabel="Prix d'Achat"
                                    hrefBase="/dashboard/purchase/delivery-notes"
                                    movements={supplierRows}
                                />
                            </TabsContent>

                            <TabsContent value="customer">
                                <MovementSection
                                    emptyLabel="Aucun mouvement de vente"
                                    counterpartyLabel="Client"
                                    priceLabel="Prix de Vente"
                                    hrefBase="/dashboard/sales/delivery-notes"
                                    movements={customerRows}
                                />
                            </TabsContent>
                        </Tabs>
                    </>
                )}
            </div>
        </div>
    )
}
