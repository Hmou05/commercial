"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import type { Warehouse } from "@/lib/types"
import { createWarehouse, updateWarehouse } from "./actions"

interface WarehouseFormProps {
  warehouse: Warehouse | null
  onSuccess: () => void
}

export function WarehouseForm({ warehouse, onSuccess }: WarehouseFormProps) {
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)

    const result = warehouse ? await updateWarehouse(warehouse.id, formData) : await createWarehouse(formData)

    if (result.success) {
      toast.success(warehouse ? "Warehouse updated successfully" : "Warehouse created successfully")
      onSuccess()
    } else {
      toast.error(result.error || "An error occurred")
    }

    setLoading(false)
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name *</Label>
        <Input id="name" name="name" defaultValue={warehouse?.name} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="location">Location *</Label>
        <Input id="location" name="location" defaultValue={warehouse?.location || ""} required />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : warehouse ? "Update Warehouse" : "Create Warehouse"}
        </Button>
      </div>
    </form>
  )
}
