"use client"
import { format } from "date-fns"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Plus, Eye, CreditCard, Pencil, Trash2 } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { deleteSupplierInvoice } from "./actions"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"
import { useState } from "react"
import type { PurchaseInvoice } from "@/lib/types"

interface InvoiceWithDetails extends PurchaseInvoice {
  supplier_name: string
  payment_count?: number
  has_dn?: boolean
}

interface SupplierInvoicesClientProps {
  invoices: InvoiceWithDetails[]
}

export function SupplierInvoicesClient({ invoices }: SupplierInvoicesClientProps) {
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const handleDelete = async () => {
    if (!deleteId) return
    const result = await deleteSupplierInvoice(deleteId)
    if (result.success) {
      toast.success("Facture supprimée")
    } else {
      toast.error(result.error || "Échec de la suppression de la facture")
    }
    setDeleteId(null)
  }

  const columns: ColumnDef<InvoiceWithDetails>[] = [
    {
      accessorKey: "invoice_number",
      header: "N° Facture",
      cell: ({ row }) => <span className="font-mono font-medium">FAP-{row.getValue("invoice_number")}</span>,
    },
    {
      accessorKey: "supplier_name",
      header: "Fournisseur",
      cell: ({ row }) => <span className="font-medium">{row.getValue("supplier_name")}</span>,
    },
    {
      accessorKey: "total_ttc",
      header: "Montant",
      cell: ({ row }) => {
        const amount = Number.parseFloat(row.getValue("total_ttc"))
        return amount.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })
      },
    },
    {
      id: "balance",
      header: "Solde",
      cell: ({ row }) => {
        const total = row.original.total_ttc
        const paid = row.original.amount_paid || 0
        // Fix floating point errors and handle negative zero
        const balance = Math.round((total - paid) * 100) / 100

        return (
          <span className={balance > 0 ? "text-orange-600 font-medium" : "text-green-600"}>
            {balance.toLocaleString("fr-FR", { style: "currency", currency: "MAD" })}
          </span>
        )
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        const isPaid = status === "paid"
        return (
          <Badge
            variant={isPaid ? "default" : "secondary"}
            className={
              isPaid
                ? "bg-green-100 text-green-800 hover:bg-green-100"
                : "bg-orange-100 text-orange-800 hover:bg-orange-100"
            }
          >
            {status.toUpperCase()}
          </Badge>
        )
      },
    },
    {
      accessorKey: "created_at",
      header: "Date",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"))
        return format(date, "dd/MM/yyyy")
      },
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const invoice = row.original
        const isEditDisabled = Number(invoice.payment_count) > 0
        const isDeleteDisabled = Number(invoice.payment_count) > 0

        return (
          <div className="flex justify-end gap-2">
            <Link href={`/dashboard/purchase/invoices/${invoice.id}`}>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" title="Voir">
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            {isEditDisabled ? (
              <Button
                variant="ghost"
                size="icon"
                disabled
                className="h-8 w-8 text-gray-400 opacity-50"
                title="Modification impossible (paiements existants)"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            ) : (
              <Link href={`/dashboard/purchase/invoices/${invoice.id}?mode=edit`}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                  title="Modifier"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </Link>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => {
                setDeleteId(invoice.id)
                setDeleteDialogOpen(true)
              }}
              disabled={isDeleteDisabled}
              title={isDeleteDisabled ? "Suppression impossible (paiements existants)" : "Supprimer"}
            >
              <Trash2 className={`h-4 w-4 ${isDeleteDisabled ? "opacity-50" : ""}`} />
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <>
      <Tabs defaultValue="all" className="space-y-4">
        <div className="mb-4">
          <TabsList className="h-10 w-fit">
            <TabsTrigger value="all">Tous</TabsTrigger>
            <TabsTrigger value="unpaid">Non payés</TabsTrigger>
            <TabsTrigger value="partial">Partiels</TabsTrigger>
            <TabsTrigger value="paid">Payés</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all" className="space-y-4">
          <DataTable
            columns={columns}
            data={invoices}
            searchKey="supplier_name"
            searchPlaceholder="Rechercher par fournisseur..."
            filters={[
              {
                columnId: "supplier_name",
                title: "Fournisseur",
                options: Array.from(new Set(invoices.map((i) => i.supplier_name))).map((name) => ({
                  label: name,
                  value: name,
                })),
              },
            ]}
          >
            <Button asChild size="sm">
              <Link href="/dashboard/purchase/invoices/new">
                <Plus className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
        <TabsContent value="unpaid" className="space-y-4">
          <DataTable
            columns={columns}
            data={invoices.filter((i) => i.status === "unpaid")}
            searchKey="supplier_name"
            searchPlaceholder="Rechercher par fournisseur..."
          >
            <Button asChild size="sm">
              <Link href="/dashboard/purchase/invoices/new">
                <Plus className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
        <TabsContent value="partial" className="space-y-4">
          <DataTable
            columns={columns}
            data={invoices.filter((i) => i.status === "partial")}
            searchKey="supplier_name"
            searchPlaceholder="Rechercher par fournisseur..."
          >
            <Button asChild size="sm">
              <Link href="/dashboard/purchase/invoices/new">
                <Plus className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
        <TabsContent value="paid" className="space-y-4">
          <DataTable
            columns={columns}
            data={invoices.filter((i) => i.status === "paid")}
            searchKey="supplier_name"
            searchPlaceholder="Rechercher par fournisseur..."
          >
            <Button asChild size="sm">
              <Link href="/dashboard/purchase/invoices/new">
                <Plus className="mr-2 h-4 w-4" />
                Nouvelle Facture
              </Link>
            </Button>
          </DataTable>
        </TabsContent>
      </Tabs>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Supprimer la facture"
        description="Êtes-vous sûr de vouloir supprimer cette facture ? Cette action ne peut pas être annulée."
        confirmText="Supprimer"
        cancelText="Annuler"
      />
    </>
  )
}
