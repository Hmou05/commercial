"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Plus, Trash2, Package } from "lucide-react"
import type { Product, Tax, ProductComponent } from "@/lib/types"
import { createKit, updateKit } from "./actions"
import { ProductSearch } from "@/components/documents/product-search"

interface KitFormProps {
    kit: Product | null
    kitComponents?: ProductComponent[]
    taxes: Tax[]
    categories: Array<{ id: string; name: string }>
    products: Product[]
    onSuccess: () => void
}

interface ComponentLine {
    /** Client row key: Math.random() for new rows, the DB id for loaded ones. */
    id: number | string
    product_id: string | ""
    product_name: string
    quantity: number
    price: number
    buy_price_ht: number
    buy_price_ttc: number
}

export function KitForm({ kit, kitComponents, taxes, categories, products, onSuccess }: KitFormProps) {
    const [loading, setLoading] = useState(false)

    // Form State
    const [name, setName] = useState(kit?.name || "")
    const [selectedTaxId, setSelectedTaxId] = useState<string | undefined>(kit?.tax_id || undefined)
    const [installationCost, setInstallationCost] = useState(kit?.installation_cost || 0)

    // Components State
    const [components, setComponents] = useState<ComponentLine[]>([])

    // Filter out Service category and composed products (can't add a kit to a kit)
    const productCategories = categories.filter(c => c.name !== "Service")
    const availableProducts = products.filter(p => p.product_type !== "composed" && p.product_type !== "service")

    // Find matching component product to get buy prices
    function getProductById(productId: string | "") {
        if (!productId) return null
        return availableProducts.find(p => p.id === productId)
    }

    // Initialize components from kit
    useEffect(() => {
        if (kitComponents && kitComponents.length > 0) {
            const initialComponents = kitComponents.map(kc => {
                const product = getProductById(kc.component_product_id)
                return {
                    id: kc.id,
                    product_id: kc.component_product_id,
                    product_name: kc.component_name || "",
                    quantity: Number(kc.quantity),
                    price: Number(kc.component_price) || Number(product?.sell_price) || 0,
                    buy_price_ht: Number(kc.component_buy_price_ht ?? product?.buy_price_ht) || 0,
                    buy_price_ttc: Number(kc.component_buy_price_ttc ?? product?.buy_price_ttc) || 0,
                }
            })
            setComponents(initialComponents)
        }
    }, [kitComponents])

    // Selected tax rate
    const selectedTax = taxes.find(t => t.id === selectedTaxId)
    const taxRate = selectedTax ? selectedTax.rate / 100 : 0

    // Calculate totals
    const totals = useMemo(() => {
        const productsTotal = components.reduce((sum, c) => sum + (c.price * c.quantity), 0)
        const totalCost = components.reduce((sum, c) => sum + (c.buy_price_ht * c.quantity), 0)
        const instCost = Number(installationCost) || 0
        const ht = productsTotal + instCost
        const ttc = ht * (1 + taxRate)
        const margin = ht - totalCost
        const marginRate = totalCost > 0 ? (margin / totalCost) * 100 : 0
        return {
            productsTotal,
            totalCost,
            installationCost: instCost,
            ht,
            ttc,
            margin,
            marginRate,
        }
    }, [components, installationCost, taxRate])

    function handleAddComponent() {
        setComponents([
            ...components,
            {
                id: Math.random(),
                product_id: "" as any,
                product_name: "",
                quantity: 1,
                price: 0,
                buy_price_ht: 0,
                buy_price_ttc: 0,
            }
        ])
    }

    function handleRemoveComponent(id: number | string) {
        setComponents(components.filter(c => c.id !== id))
    }

    function handleSelectProduct(lineId: number | string, productId: string) {
        const product = availableProducts.find(p => p.id === productId)
        if (!product) return

        setComponents(components.map(c => {
            if (c.id === lineId) {
                return {
                    ...c,
                    product_id: productId,
                    product_name: product.name,
                    price: product.sell_price,
                    buy_price_ht: product.buy_price_ht || 0,
                    buy_price_ttc: product.buy_price_ttc || 0,
                }
            }
            return c
        }))
    }

    function handleUpdateQuantity(lineId: number | string, quantity: number) {
        setComponents(components.map(c => {
            if (c.id === lineId) {
                return { ...c, quantity: Math.max(0.001, quantity) }
            }
            return c
        }))
    }

    async function handleSubmit() {
        if (!name.trim()) {
            toast.error("Please enter a kit name")
            return
        }

        if (!selectedTaxId) {
            toast.error("Please select a tax rate")
            return
        }

        const validComponents = components.filter(c => c.product_id)
        if (validComponents.length === 0) {
            toast.error("Please add at least one component to the kit")
            return
        }

        setLoading(true)

        const data = {
            name: name.trim(),
            tax_id: selectedTaxId,
            installation_cost: Number(installationCost) || 0,
            components: validComponents.map(c => ({
                product_id: c.product_id,
                quantity: c.quantity,
            }))
        }

        const result = kit
            ? await updateKit(kit.id, data)
            : await createKit(data)

        if (result.success) {
            toast.success(kit ? "Kit updated successfully" : "Kit created successfully")
            onSuccess()
        } else {
            toast.error(result.error || "An error occurred")
        }

        setLoading(false)
    }

    return (
        <div className="space-y-4">
            {/* Basic Info */}
            <div className="grid grid-cols-3 gap-3">
                <div className="col-span-3 lg:col-span-1 space-y-1.5">
                    <Label htmlFor="name" className="text-xs font-semibold uppercase tracking-widest opacity-60">Nom du Kit *</Label>
                    <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ex: Kit Solaire 5KW"
                        required
                        className="h-10 rounded-xl"
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="installation_cost" className="text-xs font-semibold uppercase tracking-widest opacity-60">Frais d&apos;Installation (DH)</Label>
                    <Input
                        id="installation_cost"
                        type="number"
                        step="0.01"
                        min="0"
                        value={installationCost}
                        onChange={(e) => setInstallationCost(parseFloat(e.target.value) || 0)}
                        placeholder="0.00"
                        className="h-10 rounded-xl font-mono"
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="tax_id" className="text-xs font-semibold uppercase tracking-widest opacity-60">TVA *</Label>
                    <Select
                        value={selectedTaxId || undefined}
                        onValueChange={(v) => setSelectedTaxId(v || undefined)}
                        required
                    >
                        <SelectTrigger className="h-10 rounded-xl">
                            <SelectValue placeholder="Choisir TVA" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-none shadow-2xl">
                            {taxes.map((tax) => (
                                <SelectItem key={tax.id} value={tax.id} className="rounded-lg">
                                    {tax.name} ({tax.rate}%)
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Components Section */}
            <Card className="border-border/40 shadow-none bg-muted/20 overflow-hidden rounded-lg">
                <CardHeader className="py-3 px-4 bg-muted/30 border-b border-border/40">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-xs font-semibold uppercase tracking-widest flex items-center gap-2 opacity-70">
                            <Package className="h-3.5 w-3.5" />
                            Composants du Kit
                        </CardTitle>
                        <Button type="button" variant="outline" size="sm" onClick={handleAddComponent} className="h-8 rounded-lg text-xs font-semibold uppercase tracking-widest">
                            <Plus className="h-3 w-3 mr-1" />
                            Ajouter un article
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    {components.length === 0 ? (
                        <div className="text-center py-6 text-muted-foreground text-xs italic">
                            Aucun composant ajouté. Cliquez sur &quot;Ajouter un article&quot; pour commencer.
                        </div>
                    ) : (
                        <div className="max-h-[280px] overflow-y-auto">
                            <Table>
                                <TableHeader className="sticky top-0 bg-muted/30 backdrop-blur-sm z-10 shadow-sm">
                                    <TableRow className="border-border/40 hover:bg-transparent">
                                        <TableHead className="text-xs uppercase font-semibold tracking-widest py-2">Article</TableHead>
                                        <TableHead className="text-xs uppercase font-semibold tracking-widest py-2 text-center w-[100px]">Qté</TableHead>
                                        <TableHead className="text-xs uppercase font-semibold tracking-widest py-2 text-right">Prix Revient</TableHead>
                                        <TableHead className="text-xs uppercase font-semibold tracking-widest py-2 text-right">P.U HT</TableHead>
                                        <TableHead className="text-xs uppercase font-semibold tracking-widest py-2 text-right">Total HT</TableHead>
                                        <TableHead className="text-xs uppercase font-semibold tracking-widest py-2 text-center w-[60px]">Stock</TableHead>
                                        <TableHead className="w-[40px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {components.map((comp) => {
                                        const product = getProductById(comp.product_id)
                                        const stock = Number(product?.total_stock ?? product?.stock ?? 0)
                                        return (
                                        <TableRow key={comp.id} className="border-border/20 group">
                                            <TableCell className="py-2">
                                                <ProductSearch
                                                    products={availableProducts}
                                                    value={comp.product_id}
                                                    onSelect={(productId) => handleSelectProduct(comp.id, productId)}
                                                    placeholder="Rechercher..."
                                                />
                                            </TableCell>
                                            <TableCell className="py-2">
                                                <Input
                                                    type="number"
                                                    step="0.001"
                                                    min="0.001"
                                                    value={comp.quantity}
                                                    onChange={(e) => handleUpdateQuantity(comp.id, parseFloat(e.target.value) || 1)}
                                                    className="w-20 h-9 rounded-lg text-center font-mono text-xs"
                                                />
                                            </TableCell>
                                            <TableCell className="py-2 text-right font-mono text-xs text-muted-foreground">
                                                {comp.buy_price_ht.toFixed(2)}
                                            </TableCell>
                                            <TableCell className="py-2 text-right font-mono text-xs text-muted-foreground">
                                                {comp.price.toFixed(2)}
                                            </TableCell>
                                            <TableCell className="py-2 text-right font-mono text-xs font-bold text-primary">
                                                {(comp.price * comp.quantity).toFixed(2)}
                                            </TableCell>
                                            <TableCell className="py-2 text-center">
                                                {product ? (
                                                    <span className={cn(
                                                        "text-xs font-mono px-1.5 py-0.5 rounded-full",
                                                        stock > 0 ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400"
                                                    )}>
                                                        {stock}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">—</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-2">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleRemoveComponent(comp.id)}
                                                    className="h-8 w-8 text-destructive/50 hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )})}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Totals & Submit */}
            <div className="flex flex-col sm:flex-row items-end sm:items-center justify-between gap-4 pt-2 border-t border-border/40">
                <div className="flex flex-wrap gap-6">
                    <div className="flex flex-col">
                        <span className="text-[9px] font-semibold uppercase tracking-widest opacity-50">Total Coût HT</span>
                        <span className="font-mono text-sm font-bold text-muted-foreground">{totals.totalCost.toFixed(2)}</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[9px] font-semibold uppercase tracking-widest opacity-50">Articles HT</span>
                        <span className="font-mono text-sm font-bold">{totals.productsTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[9px] font-semibold uppercase tracking-widest opacity-50">Pose HT</span>
                        <span className="font-mono text-sm font-bold">{totals.installationCost.toFixed(2)}</span>
                    </div>
                    {selectedTax && (
                        <div className="flex flex-col">
                            <span className="text-[9px] font-semibold uppercase tracking-widest opacity-50">TVA ({selectedTax.rate}%)</span>
                            <span className="font-mono text-sm font-bold text-amber-600">{(totals.ht * taxRate).toFixed(2)}</span>
                        </div>
                    )}
                    <div className="flex flex-col">
                        <span className="text-[9px] font-semibold uppercase tracking-widest opacity-50">Marge</span>
                        <span className={cn(
                            "font-mono text-sm font-bold",
                            totals.margin >= 0 ? "text-green-600" : "text-red-600"
                        )}>
                            {totals.margin.toFixed(2)} ({totals.marginRate.toFixed(1)}%)
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className="flex flex-col items-end">
                        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Total HT</span>
                        <span className="text-base font-bold">{totals.ht.toFixed(2)}</span>
                        <span className="text-xs font-semibold uppercase tracking-widest text-primary">Total TTC</span>
                        <span className="text-xl font-semibold text-primary tracking-tight">{totals.ttc.toFixed(2)}</span>
                    </div>

                    <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading}
                        className="h-12 px-8 rounded-lg font-semibold uppercase tracking-widest shadow-sm transition-all "
                    >
                        {loading ? "Enregistrement..." : kit ? "Modifier le Kit" : "Créer le Kit"}
                    </Button>
                </div>
            </div>
        </div>
    )
}
