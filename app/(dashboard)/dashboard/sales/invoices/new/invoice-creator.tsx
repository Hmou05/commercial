"use client"

import { useState } from "react"
import type { Customer, Product } from "@/lib/types"
import { DocumentSourceSelector } from "@/components/documents/source-selector"
import { InvoiceForm } from "../invoice-form"
import { getDeliveryNoteItems } from "../actions"
import { toast } from "sonner"

interface InvoiceCreatorProps {
    customers: Customer[]
    products: (Product & { tax_rate: number })[]
    validatedDeliveryNotes: any[]
}

export function InvoiceCreator({
    customers,
    products,
    validatedDeliveryNotes,
}: InvoiceCreatorProps) {
    const [step, setStep] = useState<"select" | "form">("select")
    const [initialData, setInitialData] = useState<any>(null)

    const handleSelectManual = () => {
        setInitialData(null)
        setStep("form")
    }

    const handleSelectSources = async (ids: string[]) => {
        try {
            const items = await getDeliveryNoteItems(ids)
            if (items.length === 0) {
                toast.error("No items found in selected delivery notes")
                return
            }

            const selectedDNs = validatedDeliveryNotes.filter(dn => ids.includes(dn.id))
            const customerId = selectedDNs[0]?.customer_id

            setInitialData({
                customer_id: customerId,
                items: items.map((item: any) => ({
                    product_id: item.product_id,
                    qty: item.qty,
                    price: item.price,
                    total: item.total,
                    order_no: item.order_no,
                })),
                sourceDeliveryNoteIds: ids,
            })
            setStep("form")
        } catch (error) {
            console.error("Error fetching delivery note items:", error)
            toast.error("Failed to import items")
        }
    }

    if (step === "select") {
        return (
            <DocumentSourceSelector
                type="invoice"
                sourceDocuments={validatedDeliveryNotes.map((dn) => ({
                    id: dn.id,
                    number: dn.delivery_note_number,
                    date: dn.date || dn.created_at,
                    customer_name: dn.customer_name,
                    total_ttc: Number(dn.total_ttc),
                }))}
                onSelectManual={handleSelectManual}
                onSelectSources={handleSelectSources}
            />
        )
    }

    return (
        <InvoiceForm
            customers={customers}
            products={products}
            initialData={initialData}
        />
    )
}
