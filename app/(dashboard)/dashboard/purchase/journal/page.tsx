
import { query } from "@/lib/db"
import { JournalClient } from "../../sales/journal/journal-client"
import PageHeader from "@/components/layout/PageHeader"
import { requirePermission } from "@/lib/auth"

async function getPurchaseJournal() {
    // This query combines Purchase Orders, BL, Invoices, Payments, and Returns into a single chronological journal
    return await query<any>(`
        -- 1. Orders (Debit, though technically not affecting balance until BL/Invoice, often tracked)
        -- Removing Orders from financial journal as they don't affect accounting balance in this ERP model
        /*
        SELECT 
            po.date, 
            'Commande' as type, 
            po.order_number::text as reference,
            s.name as partner_name,
            po.total_ttc as debit,
            0 as credit,
            po.id as doc_id,
            '/dashboard/purchase/orders/' || po.id as link
        FROM purchase_orders po
        JOIN suppliers s ON po.supplier_id = s.id
        */

        -- 2. Delivery Notes (Validated increase balance)
        SELECT 
            dn.date, 
            'Bons de Réception' as type, 
            dn.delivery_note_number::text as reference,
            s.name as partner_name,
            dn.total_ttc as debit,
            0 as credit,
            dn.id as doc_id,
            '/dashboard/purchase/delivery-notes/' || dn.id as link
        FROM purchase_delivery_notes dn
        JOIN suppliers s ON dn.supplier_id = s.id
        WHERE dn.status = 'received'

        UNION ALL

        -- 3. Invoices (Only those NOT linked to a BL)
        SELECT 
            pi.date, 
            'Facture Fournisseur' as type, 
            pi.invoice_number::text as reference,
            s.name as partner_name,
            pi.total_ttc as debit,
            0 as credit,
            pi.id as doc_id,
            '/dashboard/purchase/invoices/' || pi.id as link
        FROM purchase_invoices pi
        JOIN suppliers s ON pi.supplier_id = s.id
        WHERE NOT EXISTS (
            SELECT 1 FROM document_relationships dr 
            WHERE dr.child_document_id = pi.id 
            AND dr.child_document_type = 'purchase_invoices'
            AND dr.parent_document_type = 'purchase_delivery_notes'
        )

        UNION ALL

        -- 4. Payments (Decrease balance)
        SELECT 
            p.created_at::date as date,
            'Paiement (' || p.method || ')' as type,
            COALESCE(pi.invoice_number::text, 'Paiement') as reference,
            s.name as partner_name,
            0 as debit,
            p.amount as credit,
            p.id as doc_id,
            '/dashboard/purchase/payments/' || p.id as link
        FROM supplier_payments p
        LEFT JOIN purchase_invoices pi ON p.invoice_id = pi.id
        JOIN suppliers s ON (pi.supplier_id = s.id OR (pi.id IS NULL AND s.id = (SELECT supplier_id FROM purchase_invoices WHERE id = p.invoice_id)))

        UNION ALL

        -- 5. Returns (Decrease balance)
        SELECT 
            pr.return_date::date as date,
            'Retour Fournisseur' as type,
            pr.return_number::text as reference,
            s.name as partner_name,
            0 as debit,
            pr.total_ttc as credit,
            pr.id as doc_id,
            '/dashboard/purchase/returns' as link
        FROM purchase_returns pr
        JOIN suppliers s ON pr.supplier_id = s.id

        ORDER BY date DESC
    `)
}

export default async function PurchaseJournalPage() {
    const session = await requirePermission("manage_invoices")
    const data = await getPurchaseJournal()

    return (
        <div className="space-y-6">
            <PageHeader title="Journal Achats" description="Consultez le journal complet de vos transactions d'achat, y compris les commandes, les bons de réception, les factures, les paiements et les retours." />
            <JournalClient data={data} title="Journal Achats" />
        </div>
    )
}
