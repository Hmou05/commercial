
"use client"

import type { Supplier } from "@/lib/types"
import { DataTable } from "@/components/ui/data-table"
import type { ColumnDef } from "@tanstack/react-table"

interface BalanceClientProps {
    data: Supplier[]
}

const columns: ColumnDef<Supplier>[] = [
    {
        accessorKey: "name",
        header: "Fournisseur",
        cell: ({ row }) => <span className="font-medium">{row.getValue("name")}</span>,
    },
    {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => <span className="capitalize">{row.getValue("type")}</span>,
    },
    {
        accessorKey: "balance",
        header: "Solde (TTC)",
        cell: ({ row }) => {
            const balance = parseFloat(row.getValue("balance"))
            return (
                <span className={`font-bold ${balance > 0 ? "text-destructive" : balance < 0 ? "text-green-500" : ""}`}>
                    {balance.toLocaleString('fr-FR', { style: 'currency', currency: 'MAD' })}
                </span>
            )
        },
    },
    {
        accessorKey: "phone",
        header: "Téléphone",
    },
    {
        accessorKey: "ice",
        header: "ICE",
    },
]

export function SupplierBalanceClient({ data }: BalanceClientProps) {
    return (
        <div className="rounded-xl border bg-card text-card-foreground shadow-sm">
            <DataTable
                columns={columns}
                data={data}
                searchKey="name"
                searchPlaceholder="Rechercher un fournisseur..."
            />
        </div>
    )
}
