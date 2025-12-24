"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createWorker, updateWorker } from "./actions"
import { toast } from "sonner"

import type { Worker } from "@/lib/types"

interface WorkerFormProps {
  worker: Worker | null
  onSuccess: () => void
  onCancel: () => void
}

const roles = [
  "Manager",
  "Supervisor",
  "Team Lead",
  "Senior Staff",
  "Staff",
  "Junior Staff",
  "Intern",
  "Contractor",
]

export function WorkerForm({ worker, onSuccess, onCancel }: WorkerFormProps) {
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)

    const result = worker ? await updateWorker(worker.id, formData) : await createWorker(formData)

    if (result.success) {
      toast.success(worker ? "Worker updated successfully" : "Worker created successfully")
      onSuccess()
    } else {
      toast.error(result.error || "An error occurred")
    }

    setLoading(false)
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="first_name">First Name *</Label>
          <Input id="first_name" name="first_name" defaultValue={worker?.first_name} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="last_name">Last Name *</Label>
          <Input id="last_name" name="last_name" defaultValue={worker?.last_name} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={worker?.email || ""} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" defaultValue={worker?.phone || ""} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="role">Role</Label>
          <Select name="role" defaultValue={worker?.role || ""}>
            <SelectTrigger>
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              {roles.map((role) => (
                <SelectItem key={role} value={role}>
                  {role}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="salary">Salary</Label>
          <Input
            id="salary"
            name="salary"
            type="number"
            step="1"
            min="0"
            defaultValue={worker?.salary || ""}
            placeholder="Monthly salary"
            required
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : worker ? "Update Worker" : "Create Worker"}
        </Button>
      </div>
    </form>
  )
}
