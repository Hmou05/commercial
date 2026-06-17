
import { query } from "@/lib/db"
import { JournalClient } from "./journal-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getSalesJournal() {
    // This query combines BL, Invoices, Payments, and Returns into a single chronological journal
    return await query<any>(`
        -- 1. Delivery Notes (Validated increase balance)
        SELECT 
            dn.date, 
            'Bons de Livraison' as type, 
            dn.delivery_note_number::text as reference,
            c.name as partner_name,
            dn.total_ttc as debit,
            0 as credit,
            dn.id as doc_id,
            '/dashboard/sales/delivery-notes/' || dn.id as link
        FROM sales_delivery_notes dn
        JOIN customers c ON dn.customer_id = c.id
        WHERE dn.status = 'validated'

        UNION ALL

        -- 2. Invoices (Only those NOT linked to a BL, otherwise balance is already counted)
        -- The trigger logic in schema.sql for sales_invoices suggests direct invoices affect balance
        SELECT 
            si.date, 
            'Facture' as type, 
            si.invoice_number::text as reference,
            c.name as partner_name,
            si.total_ttc as debit,
            0 as credit,
            si.id as doc_id,
            '/dashboard/sales/invoices/' || si.id as link
        FROM sales_invoices si
        JOIN customers c ON si.customer_id = c.id
        WHERE NOT EXISTS (
            SELECT 1 FROM document_relationships dr 
            WHERE dr.child_document_id = si.id 
            AND dr.child_document_type = 'sales_invoices'
            AND dr.parent_document_type = 'sales_delivery_notes'
        )

        UNION ALL

        -- 3. Payments (Decrease balance)
        SELECT 
            p.created_at::date as date,
            'Paiement (' || p.method || ')' as type,
            COALESCE(si.invoice_number::text, 'Paiement') as reference,
            c.name as partner_name,
            0 as debit,
            p.amount as credit,
            p.id as doc_id,
            '/dashboard/sales/payments/' || p.id as link
        FROM customer_payments p
        LEFT JOIN sales_invoices si ON p.invoice_id = si.id
        JOIN customers c ON (si.customer_id = c.id OR (si.id IS NULL AND c.id = (SELECT customer_id FROM sales_invoices WHERE id = p.invoice_id)))
        -- Note: The join needs to be robust. If p.invoice_id is null, it's a general payment. 
        -- If it's linked, we get the customer from the invoice.

        UNION ALL

        -- 4. Returns (Decrease balance)
        SELECT 
            sr.return_date::date as date,
            'Retour' as type,
            sr.return_number::text as reference,
            c.name as partner_name,
            0 as debit,
            sr.total_ttc as credit,
            sr.id as doc_id,
            '/dashboard/sales/returns' as link -- Adjust link if a detail page exists
        FROM sales_returns sr
        JOIN customers c ON sr.customer_id = c.id

        ORDER BY date DESC
    `)
}

export default async function SalesJournalPage() {
    const session = await requirePermission("manage_invoices")
    const data = await getSalesJournal()

    return (
        <div className="space-y-6">
            <PageHeader title="Sales Journal" description="Chronological history of sales operations" />
            <JournalClient data={data} title="Journal Ventes" />
        </div>
    )
}
