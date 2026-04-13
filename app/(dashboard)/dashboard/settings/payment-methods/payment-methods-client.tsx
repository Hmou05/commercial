"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function PaymentMethodsClient({ initialMethods }: { initialMethods: any[] }) {
  const [methods, setMethods] = useState(initialMethods)
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({ name: "", number: "" })

  const handleAdd = () => {
    if (!formData.name.trim()) return
    setMethods([
      ...methods,
      {
        id: Math.random(),
        name: formData.name,
        number: formData.number,
        created_at: new Date(),
      },
    ])
    setFormData({ name: "", number: "" })
    setOpen(false)
  }

  const handleDelete = (id: number) => {
    setMethods(methods.filter((m) => m.id !== id))
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4">
        {methods.map((method) => (
          <Card key={method.id}>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="font-semibold">{method.name}</p>
                {method.number && <p className="text-sm text-muted-foreground">••• {method.number.slice(-4)}</p>}
              </div>
              <Button variant="destructive" size="sm" onClick={() => handleDelete(method.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full bg-transparent">
            Add Payment Method
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Payment Method</DialogTitle>
            <DialogDescription>Add a new payment method for invoices</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Method Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Credit Card, Bank Transfer"
              />
            </div>
            <div>
              <Label htmlFor="number">Account Number (Optional)</Label>
              <Input
                id="number"
                value={formData.number}
                onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                placeholder="Last 4 digits"
              />
            </div>
            <Button onClick={handleAdd} className="w-full">
              Add Method
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
