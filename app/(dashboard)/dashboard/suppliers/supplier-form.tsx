"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import type { Supplier } from "@/lib/types"
import { createSupplier, updateSupplier } from "./actions"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface SupplierFormProps {
  supplier: Supplier | null
  onSuccess: () => void
}

export function SupplierForm({ supplier, onSuccess }: SupplierFormProps) {
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)

    const result = supplier ? await updateSupplier(supplier.id, formData) : await createSupplier(formData)

    if (result.success) {
      toast.success(supplier ? "Supplier updated successfully" : "Supplier created successfully")
      onSuccess()
    } else {
      toast.error(result.error || "An error occurred")
    }

    setLoading(false)
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="type">Type *</Label>
          <Select name="type" defaultValue={supplier?.type || "enterprise"} required>
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="person">Person</SelectItem>
              <SelectItem value="enterprise">Enterprise</SelectItem>
              <SelectItem value="association">Association</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="col-span-2 space-y-2">
          <Label htmlFor="name">Name *</Label>
          <Input className="uppercase" id="name" name="name" defaultValue={supplier?.name} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" defaultValue={supplier?.phone || ""} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={supplier?.email || ""} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ice">ICE</Label>
          <Input id="ice" name="ice" defaultValue={supplier?.ice || ""} maxLength={15} />
        </div>

        <div className="col-span-2 space-y-2">
          <Label htmlFor="address">Address</Label>
          <Textarea id="address" name="address" defaultValue={supplier?.address || ""} rows={3} />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : supplier ? "Update Supplier" : "Create Supplier"}
        </Button>
      </div>
    </form>
  )
}
