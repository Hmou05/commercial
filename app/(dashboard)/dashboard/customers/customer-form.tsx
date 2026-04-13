"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import type { Customer } from "@/lib/types"
import { createCustomer, updateCustomer } from "./actions"

interface CustomerFormProps {
  customer: Customer | null
  onSuccess: () => void
}

export function CustomerForm({ customer, onSuccess }: CustomerFormProps) {
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)

    const result = customer ? await updateCustomer(customer.id, formData) : await createCustomer(formData)

    if (result.success) {
      toast.success(customer ? "Customer updated successfully" : "Customer created successfully")
      onSuccess()
    } else {
      toast.error(result.error || "An error occurred")
    }

    setLoading(false)
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-2">
          <Label htmlFor="name">Name *</Label>
          <Input className="uppercase" id="name" name="name" defaultValue={customer?.name} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="type">Type *</Label>
          <Select name="type" defaultValue={customer?.type || "enterprise"}>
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

        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" defaultValue={customer?.phone || ""} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={customer?.email || ""} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ice">ICE</Label>
          <Input id="ice" name="ice" defaultValue={customer?.ice || ""} maxLength={15} />
        </div>

        <div className="col-span-2 space-y-2">
          <Label htmlFor="address">Address</Label>
          <Textarea id="address" name="address" defaultValue={customer?.address || ""} rows={3} />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : customer ? "Update Customer" : "Create Customer"}
        </Button>
      </div>
    </form>
  )
}

