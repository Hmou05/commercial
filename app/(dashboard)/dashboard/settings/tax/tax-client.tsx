"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AlertCircle, Trash2, Edit2 } from "lucide-react"
import { createTax, updateTax, deleteTax } from "./actions"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"

export function TaxClient({ initialTaxes }: { initialTaxes: any[] }) {
  const [taxes, setTaxes] = useState(initialTaxes)
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({ name: "", rate: "" })
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (editingId) {
        await updateTax(Number(editingId), {
          name: formData.name,
          rate: Number.parseFloat(formData.rate),
        })
        setTaxes(
          taxes.map((t) =>
            t.id === editingId ? { ...t, name: formData.name, rate: Number.parseFloat(formData.rate) } : t,
          ),
        )
      } else {
        const result = await createTax({
          name: formData.name,
          rate: Number.parseFloat(formData.rate),
        })
        if (result.success && result.id) {
          setTaxes([...taxes, { id: result.id, name: formData.name, rate: Number.parseFloat(formData.rate) }])
        }
      }

      setFormData({ name: "", rate: "" })
      setEditingId(null)
    } catch (error) {
      console.error("Error saving tax:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    setLoading(true)

    try {
      await deleteTax(deleteId)
      setTaxes(taxes.filter((t) => t.id !== deleteId))
    } catch (error) {
      console.error("Error deleting tax:", error)
    } finally {
      setLoading(false)
      setDeleteId(null)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add New Tax Rate</CardTitle>
          <CardDescription>Create a new tax configuration</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Tax Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., VAT, Sales Tax"
                  required
                />
              </div>
              <div>
                <Label htmlFor="rate">Tax Rate (%) *</Label>
                <Input
                  id="rate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={formData.rate}
                  onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
                  placeholder="e.g., 20"
                  required
                />
              </div>
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : editingId ? "Update Tax" : "Add Tax"}
            </Button>
            {editingId && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingId(null)
                  setFormData({ name: "", rate: "" })
                }}
              >
                Cancel
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {taxes.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-8">
              <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-semibold">No taxes configured</p>
              <p className="text-sm text-muted-foreground">Add your first tax rate above</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Configured Tax Rates</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {taxes.map((tax) => (
                  <div key={tax.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">{tax.name}</p>
                      <p className="text-sm text-muted-foreground">{tax.rate}% tax rate</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingId(tax.id)
                          setFormData({ name: tax.name, rate: tax.rate.toString() })
                        }}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => {
                        setDeleteId(tax.id)
                        setDeleteDialogOpen(true)
                      }} disabled={loading}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
        <DeleteConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          onConfirm={handleDelete}
          title="Delete Tax Rate"
          description="Are you sure you want to delete this tax rate? This may affect existing documents."
        />
      </div>
    </div>
  )
}
