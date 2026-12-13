"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

interface ProductSearchProps {
    products: any[]
    onSelect: (productId: number) => void
    value?: number | ""
    placeholder?: string
    disabled?: boolean
    customerPrices?: Record<number, number>
}

export function ProductSearch({ products, onSelect, value, placeholder = "Search product...", disabled, customerPrices }: ProductSearchProps) {
    const [open, setOpen] = React.useState(false)
    const [searchQuery, setSearchQuery] = React.useState("")

    const selectedProduct = products.find((p) => p.id === value)

    const filteredProducts = React.useMemo(() => {
        if (searchQuery.length <= 2) {
            return products
        }
        return products.filter((product) =>
            product.name.toLowerCase().includes(searchQuery.toLowerCase())
        )
    }, [products, searchQuery])

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between font-normal"
                    disabled={disabled}
                >
                    <div className="flex items-center gap-2 truncate">
                        {selectedProduct ? (
                            <>
                                <span>{selectedProduct.name}</span>
                                {selectedProduct.stock !== undefined && (
                                    <span className="text-xs text-muted-foreground">(Stock: {selectedProduct.stock})</span>
                                )}
                            </>
                        ) : placeholder}
                    </div>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="start">
                <Command shouldFilter={false}>
                    <CommandInput
                        placeholder="Search product..."
                        value={searchQuery}
                        onValueChange={setSearchQuery}
                    />
                    <CommandList>
                        {searchQuery.length > 0 && searchQuery.length <= 2 && (
                            <div className="py-2 px-4 text-xs text-muted-foreground">
                                Type 3 or more characters to filter...
                            </div>
                        )}
                        <CommandEmpty>No product found.</CommandEmpty>
                        <CommandGroup>
                            {filteredProducts.map((product) => (
                                <CommandItem
                                    key={product.id}
                                    value={product.name}
                                    onSelect={() => {
                                        onSelect(Number(product.id))
                                        setOpen(false)
                                        setSearchQuery("")
                                    }}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === product.id ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    <div className="flex flex-col flex-1">
                                        <div className="flex items-center justify-between">
                                            <span>{product.name}</span>
                                            {product.stock !== undefined && (
                                                <span className={cn(
                                                    "text-[10px] font-medium px-1.5 py-0.5 rounded-full",
                                                    product.stock > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                                                )}>
                                                    Stock: {product.stock}
                                                </span>
                                            )}
                                        </div>
                                        {product.sell_price !== undefined && (
                                            <span className="text-[10px] text-muted-foreground">{product.sell_price.toFixed(2)} MAD</span>
                                        )}
                                        {customerPrices?.[product.id] !== undefined && (
                                            <span className="text-[10px] text-blue-600 font-medium">
                                                Dernier prix client: {customerPrices[product.id].toFixed(2)} MAD
                                            </span>
                                        )}
                                    </div>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
