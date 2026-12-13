
"use client"

import { DataTable } from "@/components/ui/data-table"
import type { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import Link from "next/link"
import { FileText, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"

interface JournalEntry {
    date: string
    type: string
    reference: string
    partner_name: string
    debit: number
    credit: number
    link: string
}

const columns: ColumnDef<JournalEntry>[] = [
    {
        accessorKey: "date",
        header: "Date",
        cell: ({ row }) => {
            return format(new Date(row.getValue("date")), "dd/MM/yyyy", { locale: fr })
        }
    },
    {
        accessorKey: "type",
        header: "Type",
    },
    {
        accessorKey: "reference",
        header: "N° Pièce",
        cell: ({ row }) => (
            <span className="font-mono font-bold text-primary">
                {row.getValue("reference")}
            </span>
        )
    },
    {
        accessorKey: "partner_name",
        header: "Partenaire",
        cell: ({ row }) => <span className="font-medium">{row.getValue("partner_name")}</span>,
    },
    {
        accessorKey: "debit",
        header: "Débit (+)",
        cell: ({ row }) => {
            const amount = parseFloat(row.getValue("debit"))
            return (
                <span className={amount > 0 ? "font-bold text-destructive" : "text-muted-foreground/30"}>
                    {amount > 0 ? amount.toLocaleString('fr-FR', { style: 'currency', currency: 'MAD' }) : "-"}
                </span>
            )
        },
    },
    {
        accessorKey: "credit",
        header: "Crédit (-)",
        cell: ({ row }) => {
            const amount = parseFloat(row.getValue("credit"))
            return (
                <span className={amount > 0 ? "font-bold text-green-500" : "text-muted-foreground/30"}>
                    {amount > 0 ? amount.toLocaleString('fr-FR', { style: 'currency', currency: 'MAD' }) : "-"}
                </span>
            )
        },
    },
    {
        id: "actions",
        cell: ({ row }) => (
            <div className="text-right">
                <Button variant="ghost" size="icon" asChild>
                    <Link href={row.original.link}>
                        <ExternalLink className="h-4 w-4" />
                    </Link>
                </Button>
            </div>
        )
    }
]

interface JournalClientProps {
    data: JournalEntry[]
    title: string
}

export function JournalClient({ data, title }: JournalClientProps) {
    return (
        <div className="rounded-xl border bg-card text-card-foreground shadow-sm">
            <DataTable
                columns={columns}
                data={data}
                searchKey="partner_name"
                searchPlaceholder="Rechercher par partenaire..."
            />
        </div>
    )
}
