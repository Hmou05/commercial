"use client"

import { useState } from "react"
import { format } from "date-fns"
import { useRouter } from "next/navigation"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Eye, Pencil, Trash2, Plus } from "lucide-react"
import type { CustomerPayment, ChequeStatus } from "@/lib/types"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"
import { deletePayment, updatePayment } from "./actions"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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

import { MonthYearPicker } from "@/components/ui/month-year-picker"
import { DatePickerWithRange } from "@/components/ui/date-range-picker"
import { DateRange } from "react-day-picker"
import { isWithinInterval, startOfDay, endOfDay } from "date-fns"

interface PaymentWithDetails extends CustomerPayment {
  invoice_number: number
  customer_name: string
  payment_method_name: string
}

interface PaymentsClientProps {
  payments: PaymentWithDetails[]
}

export function PaymentsClient({ payments }: PaymentsClientProps) {
  const router = useRouter()
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<PaymentWithDetails | null>(null)
  const [loading, setLoading] = useState(false)

  // Filter State
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [monthFilter, setMonthFilter] = useState<string | undefined>()

  const filteredPayments = payments.filter((payment) => {
    const pDate = payment.created_at ? new Date(payment.created_at) : new Date()
    if (monthFilter) {
      if (format(pDate, "yyyy-MM") !== monthFilter) return false
    }
    if (dateRange?.from) {
      if (dateRange.to) {
        if (!isWithinInterval(pDate, { start: startOfDay(dateRange.from), end: endOfDay(dateRange.to) })) return false
      } else {
        if (pDate < startOfDay(dateRange.from)) return false
      }
    }
    return true
  })

  // Edit Form State
  const [editAmount, setEditAmount] = useState("")
  const [editMethod, setEditMethod] = useState("")
  const [editNotes, setEditNotes] = useState("")
  const [editDate, setEditDate] = useState("")
  const [editChequeDate, setEditChequeDate] = useState("")
  const [editClaimingDate, setEditClaimingDate] = useState("")
  const [editChequeStatus, setEditChequeStatus] = useState<ChequeStatus>("unclaimed")

  const handleDelete = async () => {
    if (!deleteId) return

    // Optimistic update or wait for reload? 
    // For payments affecting invoices, reload is safer to see updated invoice status if listed
    const result = await deletePayment(deleteId)
    if (result.success) {
      toast.success("Paiement supprimé", {
        description: "Le statut de la facture a été mis à jour."
      })
      router.refresh()
    } else {
      toast.error(result.error || "Erreur lors de la suppression")
    }
    setDeleteDialogOpen(false)
    setDeleteId(null)
  }

  const handleEdit = (payment: PaymentWithDetails) => {
    setEditingPayment(payment)
    setEditAmount(payment.amount.toString())
    setEditMethod(payment.method)
    setEditNotes(payment.notes || "")
    setEditDate(payment.created_at ? new Date(payment.created_at).toISOString().split('T')[0] : "")
    setEditChequeDate(payment.cheque_date ? new Date(payment.cheque_date).toISOString().split('T')[0] : "")
    setEditClaimingDate(payment.claiming_date ? new Date(payment.claiming_date).toISOString().split('T')[0] : "")
    setEditChequeStatus((payment.cheque_status as ChequeStatus) || "unclaimed")
    setEditDialogOpen(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPayment) return

    setLoading(true)
    const formData = new FormData()
    formData.append("amount", editAmount)
    formData.append("payment_method_id", editMethod)
    formData.append("description", editNotes)
    formData.append("date", editDate)
    formData.append("cheque_date", editChequeDate)
    formData.append("claiming_date", editClaimingDate)
    formData.append("cheque_status", editChequeStatus)

    // Note: I need to update the updatePayment action to handle 'date' if I'm allowing date editing. 
    // The previous action implementation I wrote included 'date' handling.

    const result = await updatePayment(editingPayment.id, formData)

    if (result.success) {
      toast.success("Paiement mis à jour")
      setEditDialogOpen(false)
      setEditingPayment(null)
      router.refresh()
    } else {
      toast.error(result.error || "Erreur lors de la mise à jour")
    }
    setLoading(false)
  }

  const columns: ColumnDef<PaymentWithDetails>[] = [
    {
      accessorKey: "created_at",
      header: "Date",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"))
        return format(date, "dd/MM/yyyy")
      },
    },
    {
      accessorKey: "invoice_number",
      header: "Invoice",
      cell: ({ row }) => {
        const payment = row.original
        return (
          <Link
            href={`/dashboard/sales/invoices/${payment.invoice_id}`}
            className="font-mono font-medium text-primary hover:underline"
          >
            FA-{row.getValue("invoice_number")}
          </Link>
        )
      },
    },
    {
      accessorKey: "customer_name",
      header: "Client",
      cell: ({ row }) => <span className="font-medium">{row.getValue("customer_name")}</span>,
    },
    {
      accessorKey: "amount",
      header: "Montant",
      cell: ({ row }) => {
        const amount = Number.parseFloat(row.getValue("amount"))
        return <span className="font-mono font-medium text-green-600">{formatCurrency(amount)}</span>
      },
    },
    {
      accessorKey: "payment_method_name",
      header: "Méthode",
      cell: ({ row }) => <Badge variant="outline" className="capitalize">{row.getValue("payment_method_name")}</Badge>,
    },
    {
      id: "cheque_status",
      header: "Statut",
      cell: ({ row }) => {
        const method = row.original.method
        const status = row.original.cheque_status
        if (method !== "cheque" && method !== "LCN") return <span className="text-muted-foreground text-sm">—</span>
        const variant = status === "claimed" ? "default" as const : status === "cancelled" ? "destructive" as const : "secondary" as const
        const label = status === "claimed" ? "Encaissé" : status === "cancelled" ? "Annulé" : "Non encaissé"
        return <Badge variant={variant}>{label}</Badge>
      },
    },
    {
      accessorKey: "notes",
      header: "Référence",
      cell: ({ row }) => <span className="text-muted-foreground text-sm">{row.getValue("notes") || "—"}</span>,
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const payment = row.original
        return (
          <div className="flex justify-end gap-2">
            {/* Removed View Link */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              onClick={() => handleEdit(payment)}
              title="Modifier"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => {
                setDeleteId(payment.id)
                setDeleteDialogOpen(true)
              }}
              title="Supprimer"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <>
      <DataTable
        columns={columns}
        data={filteredPayments}
        searchKey="customer_name"
        searchPlaceholder="Rechercher par client..."
        filters={[
          {
            columnId: "customer_name",
            title: "Client",
            options: Array.from(new Set(filteredPayments.map((p) => p.customer_name))).map((name) => ({
              label: name,
              value: name,
            })),
          },
          {
            columnId: "payment_method_name",
            title: "Méthode",
            options: Array.from(new Set(filteredPayments.map((p) => p.payment_method_name))).map((method) => ({
              label: method.charAt(0).toUpperCase() + method.slice(1),
              value: method,
            })),
          }
        ]}
        customFilters={
          <div className="flex items-center gap-2">
            <MonthYearPicker value={monthFilter} onChange={setMonthFilter} />
            <DatePickerWithRange date={dateRange} setDate={setDateRange} />
          </div>
        }
        onResetFilters={() => {
          setDateRange(undefined)
          setMonthFilter(undefined)
        }}
        hasActiveFilters={!!monthFilter || !!dateRange}
      >
        <Button asChild>
          <Link href="/dashboard/sales/payments/new">
            <Plus className="mr-2 h-4 w-4" />
            Enregistrer un paiement
          </Link>
        </Button>
      </DataTable>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Supprimer ce paiement ?"
        description="Cette action est irréversible. Le montant sera déduit du total payé de la facture."
        confirmText="Supprimer"
        cancelText="Annuler"
      />

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier le paiement</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Date de paiement</Label>
              <Input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Montant</Label>
              <Input
                type="number"
                step="0.01"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Mode de paiement</Label>
              <Select value={editMethod} onValueChange={setEditMethod} required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Espèces</SelectItem>
                  <SelectItem value="cheque">Chèque</SelectItem>
                  <SelectItem value="bank">Virement</SelectItem>
                  <SelectItem value="card">Carte Bancaire</SelectItem>
                  <SelectItem value="LCN">LCN</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(editMethod === "cheque" || editMethod === "LCN") && (
              <div className="grid grid-cols-2 gap-4 p-3 border rounded-lg bg-muted/30">
                <div className="space-y-2">
                  <Label>Date du {editMethod === "LCN" ? "LCN" : "chèque"}</Label>
                  <Input type="date" value={editChequeDate} onChange={(e) => setEditChequeDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Date d'encaissement</Label>
                  <Input type="date" value={editClaimingDate} onChange={(e) => setEditClaimingDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Statut</Label>
                  <Select value={editChequeStatus} onValueChange={(v) => setEditChequeStatus(v as ChequeStatus)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unclaimed">Non encaissé</SelectItem>
                      <SelectItem value="claimed">Encaissé</SelectItem>
                      <SelectItem value="cancelled">Annulé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Description, référence..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={loading}>{loading ? "Modification..." : "Enregistrer"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
