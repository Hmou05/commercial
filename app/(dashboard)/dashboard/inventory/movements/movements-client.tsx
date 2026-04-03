"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Package, Truck, ShoppingCart, ArrowDown, ArrowUp } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getSupplierMovements, getCustomerMovements } from "./actions"
import { formatDate } from "@/lib/date-utils"
import { useHeader } from "@/app/providers/header-context"
import { useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"
import Link from "next/link"

interface Product {
    id: number
    name: string
    category_name: string | null
    total_stock: number
    buy_price_ht: number
    buy_price_ttc: number
    sell_price: number
}

interface SupplierMovement {
    id: number
    delivery_note_id: number
    delivery_note_number: number
    supplier_id: number
    supplier_name: string
    qty: number
    price: number
    total: number
    date: string
}

interface CustomerMovement {
    id: number
    delivery_note_id: number
    delivery_note_number: number
    customer_id: number
    customer_name: string
    qty: number
    price: number
    total: number
    date: string
}

interface MovementsClientProps {
    products: Product[]
}

export function MovementsClient({ products }: MovementsClientProps) {
    const { setHeader } = useHeader()
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
    const [supplierMovements, setSupplierMovements] = useState<SupplierMovement[]>([])
    const [customerMovements, setCustomerMovements] = useState<CustomerMovement[]>([])
    const [loading, setLoading] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")

    useEffect(() => {
        setHeader("Mouvements de Stock", "Consultez les entrées et sorties de stock par produit")
    }, [setHeader])

    const filteredProducts = products.filter(product =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const handleProductClick = async (product: Product) => {
        setSelectedProduct(product)
        setLoading(true)

        const [suppliers, customers] = await Promise.all([
            getSupplierMovements(product.id),
            getCustomerMovements(product.id)
        ])

        setSupplierMovements(suppliers)
        setCustomerMovements(customers)
        setLoading(false)
    }

    return (
        <div className="grid grid-cols-12 gap-6">
            {/* Left Panel - Product List */}
            <div className="col-span-4">
                <Card className="h-[calc(100vh-200px)]">
                    <CardHeader className="pb-3">
                        <div className="flex flex-col gap-4">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Package className="h-4 w-4" />
                                Produits
                            </CardTitle>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Rechercher..."
                                    className="pl-9 h-9 text-xs rounded-xl border-border/40"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <ScrollArea className="h-[calc(100vh-280px)]">
                            <div className="space-y-1 px-4 pb-4">
                                {filteredProducts.map((product) => (
                                    <div
                                        key={product.id}
                                        onClick={() => handleProductClick(product)}
                                        className={`p-3 rounded-lg cursor-pointer transition-colors border ${selectedProduct?.id === product.id
                                            ? "bg-primary/10 border-primary"
                                            : "hover:bg-muted border-transparent"
                                            }`}
                                    >
                                        <p className="font-medium">{product.name}</p>
                                    </div>
                                ))}
                                {filteredProducts.length === 0 && (
                                    <div className="py-8 text-center text-muted-foreground text-xs">
                                        Aucun produit trouvé
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                    </CardContent>
                </Card>
            </div>

            {/* Right Panel - Movements Detail */}
            <div className="col-span-8 space-y-6">
                {!selectedProduct ? (
                    <Card className="h-[calc(100vh-200px)] flex items-center justify-center">
                        <div className="text-center text-muted-foreground">
                            <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>Sélectionnez un produit pour voir les mouvements</p>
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
                        {/* Product Summary */}
                        <Card>
                            <CardContent>
                                <div className="grid grid-cols-4 gap-4 text-sm">
                                    <div>
                                        <p className="text-muted-foreground">Stock Actuel</p>
                                        <p className="text-2xl font-bold">{Number(selectedProduct.total_stock).toFixed(0)}</p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground">Prix d'Achat (HT)</p>
                                        <p className="text-xl font-semibold text-blue-600">{Number(selectedProduct.buy_price_ht).toFixed(2)} MAD</p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground">Prix d'Achat (TTC)</p>
                                        <p className="text-xl font-semibold text-blue-500">{Number(selectedProduct.buy_price_ttc).toFixed(2)} MAD</p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground">Prix de Vente</p>
                                        <p className="text-xl font-semibold text-green-600">{Number(selectedProduct.sell_price).toFixed(2)} MAD</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Supplier Movements */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Truck className="h-4 w-4 text-blue-600" />
                                    Mouvements Fournisseurs (Achats)
                                    <Badge variant="outline" className="ml-auto">
                                        <ArrowDown className="h-3 w-3 mr-1 text-green-600" />
                                        {supplierMovements.reduce((sum, m) => sum + Number(m.qty), 0).toFixed(0)} unités
                                    </Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {supplierMovements.length === 0 ? (
                                    <p className="text-muted-foreground text-sm py-4 text-center">Aucun mouvement d'achat</p>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Fournisseur</TableHead>
                                                <TableHead>N° BL</TableHead>
                                                <TableHead className="text-right">Qté</TableHead>
                                                <TableHead className="text-right">Prix d'Achat</TableHead>
                                                <TableHead className="text-right">Total</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {supplierMovements.map((movement) => (
                                                <TableRow key={movement.id}>
                                                    <TableCell>{formatDate(movement.date)}</TableCell>
                                                    <TableCell className="font-medium">{movement.supplier_name}</TableCell>
                                                    <TableCell>
                                                        <Link
                                                            href={`/dashboard/purchase/delivery-notes/${movement.delivery_note_id}`}
                                                            className="text-blue-600 hover:underline"
                                                        >
                                                            #{movement.delivery_note_number}
                                                        </Link>
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono text-orange-600">
                                                        {Number(movement.qty).toFixed(0)}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono">
                                                        {Number(movement.price).toFixed(2)} MAD
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono font-medium">
                                                        {Number(movement.total).toFixed(2)} MAD
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>

                        {/* Customer Movements */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                    <ShoppingCart className="h-4 w-4 text-orange-600" />
                                    Mouvements Clients (Ventes)
                                    <Badge variant="outline" className="ml-auto">
                                        <ArrowUp className="h-3 w-3 mr-1 text-red-600" />
                                        {customerMovements.reduce((sum, m) => sum + Number(m.qty), 0).toFixed(0)} unités
                                    </Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {customerMovements.length === 0 ? (
                                    <p className="text-muted-foreground text-sm py-4 text-center">Aucun mouvement de vente</p>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Client</TableHead>
                                                <TableHead>N° BL</TableHead>
                                                <TableHead className="text-right">Qté</TableHead>
                                                <TableHead className="text-right">Prix de Vente</TableHead>
                                                <TableHead className="text-right">Total</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {customerMovements.map((movement) => (
                                                <TableRow key={movement.id}>
                                                    <TableCell>{formatDate(movement.date)}</TableCell>
                                                    <TableCell className="font-medium">{movement.customer_name}</TableCell>
                                                    <TableCell>
                                                        <Link
                                                            href={`/dashboard/sales/delivery-notes/${movement.delivery_note_id}`}
                                                            className="text-blue-600 hover:underline"
                                                        >
                                                            #{movement.delivery_note_number}
                                                        </Link>
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono text-orange-600">
                                                        {Number(movement.qty).toFixed(0)}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono">
                                                        {Number(movement.price).toFixed(2)} MAD
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono font-medium">
                                                        {Number(movement.total).toFixed(2)} MAD
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </>
                )}
            </div>
        </div>
    )
}
