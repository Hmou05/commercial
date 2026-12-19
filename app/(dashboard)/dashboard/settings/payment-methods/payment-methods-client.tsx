"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card"
import { Plus, Trash2, CheckCircle2 } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { togglePaymentMethod, addPaymentMethod, deletePaymentMethod } from "./actions"
import { toast } from "sonner"

export function PaymentMethodsClient({ initialMethods }: { initialMethods: any[] }) {
  const [methods, setMethods] = useState(initialMethods)
  const [newName, setNewName] = useState("")
  const [loading, setLoading] = useState(false)

  const handleToggle = async (id: number, current: boolean) => {
    const updated = !current
    setMethods(methods.map(m => m.id === id ? { ...m, is_active: updated } : m))
    
    const res = await togglePaymentMethod(id, updated)
    if (!res.success) {
      toast.error(res.error)
      setMethods(methods) // revert
    }
  }

  const handleAdd = async () => {
    setLoading(true)
    const res = await addPaymentMethod(newName)
    if (res.success) {
      toast.success("Method added")
      setNewName("")
      setTimeout(() => window.location.reload(), 500)
    } else {
      toast.error(res.error)
    }
    setLoading(false)
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this payment method? Usually it is better to just disable it.")) return
    
    const res = await deletePaymentMethod(id)
    if (res.success) {
      toast.success("Method deleted")
      setMethods(methods.filter(m => m.id !== id))
    } else {
      toast.error(res.error)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add New Method</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. PayPal, Crypto..." />
            <Button onClick={handleAdd} disabled={loading || !newName.trim()}>
               <Plus className="h-4 w-4 mr-2" /> Add Method
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {methods.map(m => (
          <div key={m.id} className="flex justify-between items-center p-4 bg-card border rounded-lg shadow-sm">
            <div className="flex items-center gap-4">
              <div className={`p-2 rounded-full ${m.is_active ? 'bg-green-100 text-green-600 dark:bg-green-500/15 dark:text-green-400' : 'bg-muted text-muted-foreground'}`}>
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <span className={`font-semibold text-lg ${!m.is_active && 'text-muted-foreground'}`}>{m.name}</span>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{m.is_active ? 'Enabled' : 'Disabled'}</span>
                <Switch 
                  checked={m.is_active} 
                  onCheckedChange={() => handleToggle(m.id, m.is_active)} 
                />
              </div>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(m.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        {methods.length === 0 && (
          <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg">
            No payment methods configured. Add one above.
          </div>
        )}
      </div>
    </div>
  )
}
