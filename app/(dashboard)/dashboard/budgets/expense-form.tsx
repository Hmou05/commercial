"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Receipt } from "lucide-react"
import { createExpense } from "./actions"
import { toast } from "sonner"

interface ExpenseFormProps {
    categories: any[]
    budgets: any[]
}

export function ExpenseForm({ categories, budgets }: ExpenseFormProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState<string>("")

    // Filter budgets based on selected category
    const filteredBudgets = budgets.filter(b => b.category_id === selectedCategory)

    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        const result = await createExpense(formData)
        setLoading(false)

        if (result.success) {
            toast.success("Expense recorded successfully")
            setOpen(false)
            setSelectedCategory("")
        } else {
            toast.error(result.error || "Failed to record expense")
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="gap-2 bg-primary hover:bg-primary/90">
                    <Receipt className="h-4 w-4" />
                    Enregistrer une Dépense
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Nouvelle Dépense</DialogTitle>
                </DialogHeader>
                <form onSubmit={onSubmit} className="space-y-4 pt-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="category_id">Catégorie</Label>
                            <Select name="category_id" onValueChange={setSelectedCategory} required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Choisir..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((cat) => (
                                        <SelectItem key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="budget_id">Associer à un Budget</Label>
                            <Select name="budget_id" disabled={!selectedCategory || filteredBudgets.length === 0}>
                                <SelectTrigger>
                                    <SelectValue placeholder={filteredBudgets.length === 0 ? "Aucun budget" : "Facultatif"} />
                                </SelectTrigger>
                                <SelectContent>
                                    {filteredBudgets.map((b) => (
                                        <SelectItem key={b.id} value={b.id}>
                                            {new Date(b.start_date).toLocaleDateString()} - {new Date(b.end_date).toLocaleDateString()}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="amount">Montant (MAD)</Label>
                            <Input id="amount" name="amount" type="number" step="0.01" required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="date">Date</Label>
                            <Input id="date" name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} required />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="payment_method">Moyen de Paiement</Label>
                            <Select name="payment_method" defaultValue="cash">
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cash">Espèces</SelectItem>
                                    <SelectItem value="bank">Virement Bancaire</SelectItem>
                                    <SelectItem value="cheque">Chèque</SelectItem>
                                    <SelectItem value="card">Carte Bancaire</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="type">Type de Dépense</Label>
                            <Select name="type" defaultValue="one-time">
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="one-time">Unitaire (Ponctuelle)</SelectItem>
                                    <SelectItem value="monthly">Mensuelle (Récurrente)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="reference_number">Référence (Facultatif)</Label>
                        <Input id="reference_number" name="reference_number" placeholder="Facture #, reçu..." />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea id="description" name="description" placeholder="A quoi sert cette dépense ?" required />
                    </div>

                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? "Enregistrement..." : "Confirmer la dépense"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
