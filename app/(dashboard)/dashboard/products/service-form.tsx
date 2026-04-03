"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import type { Product, Tax } from "@/lib/types"
import { createService, updateService } from "./actions"

interface ServiceFormProps {
    service: Product | null
    taxes: Tax[]
    categories: Array<{ id: number; name: string }>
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
            formData.set("category_id", serviceCategory.id.toString())
        } else {
            formData.set("category_id", "none")
        }

        // Force 20% tax rate as per requirement
        const tax20 = taxes.find(t => t.rate === 20)
        if (tax20) {
            formData.set("tax_id", tax20.id.toString())
        } else if (taxes.length > 0) {
            // If 20% is not found, fallback to first tax
            console.warn("20% tax rate not found in database, falling back to first available tax")
            formData.set("tax_id", taxes[0].id.toString())
        } else {
            // No taxes at all
            console.warn("No taxes found in database")
            formData.set("tax_id", "0")
        }

        const result = service ? await updateService(service.id, formData) : await createService(formData)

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
