"use client"

import { memo, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Package, Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import type { Product } from "./types"

interface ProductListPanelProps {
    products: Product[]
    selectedId: string | null
    onSelect: (product: Product) => void
}

// Memoized so search typing and selection don't re-render the detail pane
export const ProductListPanel = memo(function ProductListPanel({
    products,
    selectedId,
    onSelect,
}: ProductListPanelProps) {
    const [searchQuery, setSearchQuery] = useState("")

    const filteredProducts = useMemo(() => {
        const query = searchQuery.trim().toLowerCase()
        if (!query) return products
        return products.filter((product) => product.name.toLowerCase().includes(query))
    }, [products, searchQuery])

    return (
        <Card className="flex flex-col lg:h-[calc(100vh-200px)]">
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
            <CardContent className="p-0 flex-1 min-h-0">
                <ScrollArea className="h-full">
                    <div className="space-y-1 px-2 pb-2">
                        {filteredProducts.map((product) => (
                            <div
                                key={product.id}
                                onClick={() => onSelect(product)}
                                className={`p-3 rounded-lg cursor-pointer transition-colors border ${selectedId === product.id
                                    ? "bg-primary/10 border-primary"
                                    : "border-transparent hover:bg-muted"
                                    }`}
                            >
                                <p className="font-medium text-sm">{product.name}</p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {product.category_name ?? "â€”"}
                                    <span className="font-mono"> Â· {Number(product.total_stock).toFixed(0)} en stock</span>
                                </p>
                            </div>
                        ))}
                        {filteredProducts.length === 0 && (
                            <div className="py-8 text-center text-muted-foreground text-xs">
                                Aucun produit trouvÃ©
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    )
})
