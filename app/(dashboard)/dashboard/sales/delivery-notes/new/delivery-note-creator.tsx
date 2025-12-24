"use client"

import { useState } from "react"
import type { Customer, Product } from "@/lib/types"
import { DocumentSourceSelector } from "@/components/documents/source-selector"
import { DeliveryNoteForm } from "../delivery-note-form"
import { getQuoteItems } from "../actions"
import { toast } from "sonner"

interface DeliveryNoteCreatorProps {
    customers: Customer[]
    products: (Product & { tax_rate: number })[]
    warehouses: Array<{ id: string; name: string }>
    acceptedQuotes: any[]
}

export function DeliveryNoteCreator({
    customers,
    products,
    warehouses,
    acceptedQuotes,
}: DeliveryNoteCreatorProps) {
    const [step, setStep] = useState<"select" | "form">("select")
    const [initialData, setInitialData] = useState<any>(null)

    const handleSelectManual = () => {
        setInitialData(null)
        setStep("form")
    }

    const handleSelectSources = async (ids: string[]) => {
        try {
            const items = await getQuoteItems(ids)
            if (items.length === 0) {
                toast.error("No items found in selected quotes")
                return
            }

            // Use customer from first item's quote
            // Actually, we need to know the customer_id of the quote.
            // Let's find the quote in acceptedQuotes
            const selectedQuotes = acceptedQuotes.filter(q => ids.includes(q.id))
            const customerId = selectedQuotes[0]?.customer_id

            setInitialData({
                customer_id: customerId,
                items: items.map((item: any) => ({
                    product_id: item.product_id,
                    qty: item.qty,
                    price: item.price,
                    total: item.total,
                    order_no: item.order_no,
                })),
                sourceQuoteIds: ids,
            })
            setStep("form")
        } catch (error) {
            console.error("Error fetching quote items:", error)
            toast.error("Failed to import items")
        }
    }

    if (step === "select") {
        return (
            <DocumentSourceSelector
                type="delivery-note"
                sourceDocuments={acceptedQuotes.map((q) => ({
                    id: q.id,
                    number: q.quote_number,
                    date: q.date || q.created_at,
                    customer_name: q.customer_name,
                    total_ttc: Number(q.total_ttc),
                }))}
                onSelectManual={handleSelectManual}
                onSelectSources={handleSelectSources}
            />
        )
    }

    return (
        <DeliveryNoteForm
            customers={customers}
            products={products}
            warehouses={warehouses}
            initialData={initialData}
        />
    )
}
