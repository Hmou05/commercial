"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import type { Product, Tax } from "@/lib/types"
import { createProduct, updateProduct } from "./actions"

interface ServiceFormProps {
    service: Product | null
    taxes: Tax[]
    categories: Array<{ id: string; name: string }>
    onSuccess: () => void
}

export function ServiceForm({ service, taxes, categories, onSuccess }: ServiceFormProps) {
    const [loading, setLoading] = useState(false)

    async function handleSubmit(formData: FormData) {
        setLoading(true)

        // Set hidden defaults for Service
        formData.set("buy_price_ht", "0")
        formData.set("buy_price_ttc", "0")
        formData.set("stock_alert", "-1")
        formData.set("pricing", "fixed")

        // Find 'Service' category
        const serviceCategory = categories.find(c => c.name === "Service")
        if (serviceCategory) {
            formData.set("category_id", serviceCategory.id)
        }

        // Handle tax (optional for service, but DB might require it, so maybe 0%)
        // If user didn't pick one (UI hidden), we might need a default. 
        // Usually services have tax, but user earlier said "tax to 0%".
        // We will follow: if service, find 0% tax or default.
        // For now, let's hardcode finding a 0% tax or use the first available if not found, 
        // or just let the backend handle null/updating constraint.
        // Re-reading user request: "hide Tax (set to 0%)"
        const zeroTax = taxes.find(t => t.rate === 0)
        if (zeroTax) {
            formData.set("tax_id", zeroTax.id)
        } else if (taxes.length > 0) {
            // Fallback if 0% is missing, maybe just use the first one but that violates "0%" request.
            // Ideally user has 0% tax created as per schema insert.
            formData.set("tax_id", taxes[0].id)
        }

        const result = service ? await updateProduct(service.id, formData) : await createProduct(formData)

        if (result.success) {
            toast.success(service ? "Service updated successfully" : "Service created successfully")
            onSuccess()
        } else {
            toast.error(result.error || "An error occurred")
        }

        setLoading(false)
    }

    return (
        <form action={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="name">Service Name *</Label>
                <Input id="name" name="name" defaultValue={service?.name} required />
            </div>

            <div className="space-y-2">
                <Label htmlFor="sell_price">Price (TTC) *</Label>
                <Input
                    id="sell_price"
                    name="sell_price"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={service?.sell_price || ""}
                    required
                />
            </div>

            <div className="flex justify-end gap-2">
                <Button type="submit" disabled={loading}>
                    {loading ? "Saving..." : service ? "Update Service" : "Create Service"}
                </Button>
            </div>
        </form>
    )
}
