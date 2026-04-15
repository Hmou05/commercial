"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { createBudget, updateBudget } from "./actions"
import { toast } from "sonner"

const schema = z.object({
  name: z.string().min(1, "Nom requis"),
  year: z.coerce.number().min(2000),
  total_amount: z.coerce.number().min(1, "Le montant doit être supérieur à 0"),
  spent_amount: z.coerce.number().default(0),
})

export function BudgetForm({ open, onOpenChange, initialData, onSaved }: any) {
  const [loading, setLoading] = useState(false)

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initialData?.name || "",
      year: initialData?.year || new Date().getFullYear(),
      total_amount: initialData?.total_amount ? Number(initialData.total_amount) : 0,
      spent_amount: initialData?.spent_amount ? Number(initialData.spent_amount) : 0,
    },
  })

  // Watch for changes in initialData to reset form
  useState(() => {
    if (open) {
      form.reset({
        name: initialData?.name || "",
        year: initialData?.year || new Date().getFullYear(),
        total_amount: initialData?.total_amount ? Number(initialData.total_amount) : 0,
        spent_amount: initialData?.spent_amount ? Number(initialData.spent_amount) : 0,
      })
    }
  })

  const onSubmit = async (data: z.infer<typeof schema>) => {
    setLoading(true)
    try {
      const result = initialData?.id 
        ? await updateBudget(initialData.id, data)
        : await createBudget(data)

      if (result.success) {
        toast.success(initialData ? "Budget mis à jour" : "Budget créé")
        onSaved()
      } else {
        toast.error(result.error || "Erreur lors de l'enregistrement")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>{initialData ? "Modifier le Budget" : "Nouveau Budget"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>Nom du Budget <span className="text-red-500">*</span></FormLabel>
                <FormControl><Input placeholder="Ex: Q4 Marketing" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="year" render={({ field }) => (
                <FormItem>
                  <FormLabel>Année Fiscale</FormLabel>
                  <FormControl><Input type="number" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="total_amount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Alloué (MAD) <span className="text-red-500">*</span></FormLabel>
                  <FormControl><Input type="number" step="1000" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="spent_amount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Déjà dépensé (MAD)</FormLabel>
                  <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
              <Button type="submit" disabled={loading}>{loading ? "Enregistrement..." : "Confirmer"}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
