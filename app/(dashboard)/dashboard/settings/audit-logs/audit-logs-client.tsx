"use client"

import React, { useState } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { Search, Eye, History, User, Package, Users, ShoppingCart, Receipt, Calculator, Settings, ShieldAlert, Archive, Truck, CreditCard as CardIcon, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet"

interface AuditLog {
    id: number
    table_name: string
    record_id: number
    operation: string
    old_values: any
    new_values: any
    changed_by: string
    ip_address: string
    changed_at: string
    first_name: string
    last_name: string
    username: string
}

const TABLE_MAP: Record<string, string> = {
    customers: "Client",
    suppliers: "Fournisseur",
    products: "Article",
    categories: "Catégorie",
    tax: "Taxe",
    warehouses: "Entrepôt",
    stock: "Stock",
    stock_movements: "Mouvement de Stock",
    quotes: "Devis",
    quote_items: "Ligne de Devis",
    sales_delivery_notes: "Bon de Livraison",
    sales_delivery_note_items: "Ligne de BL",
    sales_invoices: "Facture",
    sales_invoice_items: "Ligne de Facture",
    sales_returns: "Retour Client",
    purchase_orders: "Commande d'Achat",
    purchase_delivery_notes: "Bon de Réception",
    purchase_invoices: "Facture d'Achat",
    customer_payments: "Paiement Client",
    supplier_payments: "Paiement Fournisseur",
    appuser: "Utilisateur",
    roles: "Rôle",
    boxes: "Conditionnement (Boîte)",
    kits: "Kit / Composition",
}

const PROPERTY_MAP: Record<string, string> = {
    // Général
    id: "ID Interne",
    name: "Nom",
    description: "Description",
    status: "Statut",
    created_at: "Date de création",
    updated_at: "Dernière modification",
    created_by: "Auteur (ID)",
    updated_by: "Modificateur (ID)",
    notes: "Notes/Commentaires",
    is_active: "Actif",
    type: "Type",
    category_id: "Catégorie",
    warehouse_id: "Entrepôt",

    // Articles / Stock
    title: "Désignation",
    sku: "Référence (SKU)",
    barcode: "Code-barres",
    qty: "Quantité en stock",
    min_qty: "Seuil d'alerte",
    buy_price_ht: "Prix d'achat (HT)",
    buy_price_ttc: "Prix d'achat (TTC)",
    sell_price: "Prix de vente",
    tax_rate: "TVA (%)",
    stock_alert: "Alerte de stock",
    units_per_box: "Unités par boîte",
    product_type: "Type d'article",
    image_url: "Image",

    // Personnes / Entreprises
    first_name: "Prénom",
    last_name: "Nom de famille",
    email: "Adresse Email",
    phone: "Téléphone",
    address: "Adresse",
    city: "Ville",
    country: "Pays",
    postal_code: "Code Postal",
    company_name: "Raison Sociale",
    ice: "ICE",
    if_number: "IF",
    rc: "RC",
    cnss: "CNSS",
    patent: "Patente",

    // Documents
    quote_number: "Numéro de Devis",
    invoice_number: "Numéro de Facture",
    delivery_note_number: "Numéro de BL",
    order_number: "Numéro de Commande",
    total_ht: "Montant HT",
    total_tva: "Montant TVA",
    total_ttc: "Montant TTC",
    amount_paid: "Montant Payé",
    payment_status: "État du paiement",
    discount_amount: "Remise (Montant)",
    discount_rate: "Remise (%)",
    issue_date: "Date d'émission",
    due_date: "Date d'échéance",
    valid_until: "Valide jusqu'au",
    customer_id: "Client",
    supplier_id: "Fournisseur",
    payment_method: "Mode de règlement",

    // Lignes de documents
    unit_price: "Prix Unitaire",
    quantity: "Quantité",
    line_total: "Total Ligne",
    product_id: "Article",
}

function getPropertyName(prop: string) {
    return PROPERTY_MAP[prop] || prop
}

function getDocumentName(tableName: string) {
    return TABLE_MAP[tableName] || tableName
}

function getRecordDescription(log: AuditLog) {
    const data = log.new_values || log.old_values || {}

    // Try to find a human readable identifier in the data
    const identifiers = [
        data.name,
        data.title,
        data.company_name,
        data.invoice_number ? `Facture #${data.invoice_number}` : null,
        data.delivery_note_number ? `BL #${data.delivery_note_number}` : null,
        data.quote_number ? `Devis #${data.quote_number}` : null,
        data.order_number ? `Commande #${data.order_number}` : null,
        data.sku ? `SKU: ${data.sku}` : null,
        data.username ? `@${data.username}` : null,
        data.first_name && data.last_name ? `${data.first_name} ${data.last_name}` : null
    ].filter(Boolean)

    if (identifiers.length > 0) return identifiers[0]

    return `ID: ${log.record_id}`
}

function getEntityIcon(tableName: string) {
    const iconClass = "h-4 w-4"
    switch (tableName) {
        case "products": return <Package className={iconClass} />
        case "customers": return <Users className={iconClass} />
        case "suppliers": return <Archive className={iconClass} />
        case "sales_invoices": return <Receipt className={iconClass} />
        case "sales_delivery_notes": return <Truck className={iconClass} />
        case "quotes": return <Calculator className={iconClass} />
        case "customer_payments":
        case "supplier_payments": return <CardIcon className={iconClass} />
        case "appuser": return <User className={iconClass} />
        default: return <Settings className={iconClass} />
    }
}

function DataGrid({ data, color }: { data: any, color: 'emerald' | 'rose' }) {
    if (!data) return null;
    const keys = Object.keys(data).filter(k => !['created_at', 'updated_at', 'id'].includes(k)).sort();

    if (keys.length === 0) return (
        <div className="p-8 text-center text-muted-foreground italic text-xs">
            Aucune donnée pertinente à afficher
        </div>
    )

    return (
        <div className="rounded-lg border border-border/40 overflow-hidden bg-card/30">
            <div className="divide-y divide-border/20">
                {keys.map(key => (
                    <div key={key} className="grid grid-cols-12 py-3 px-4 items-center hover:bg-muted/30 transition-all">
                        <div className="col-span-4">
                            <span className="font-semibold text-[11px] text-muted-foreground block">{getPropertyName(key)}</span>
                        </div>
                        <div className="col-span-8">
                            <span className="font-mono text-xs font-medium break-all">
                                {typeof data[key] === 'object' ? JSON.stringify(data[key]) : String(data[key])}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function DiffViewer({ oldValues, newValues }: { oldValues: any, newValues: any }) {
    const allKeys = Array.from(new Set([
        ...Object.keys(oldValues || {}),
        ...Object.keys(newValues || {})
    ])).filter(key => {
        const technicalFields = ['created_at', 'updated_at', 'id'];
        if (technicalFields.includes(key)) {
            return JSON.stringify(oldValues?.[key]) !== JSON.stringify(newValues?.[key]);
        }
        return true;
    }).sort()

    const changes = allKeys.filter(key => JSON.stringify(oldValues?.[key]) !== JSON.stringify(newValues?.[key]));

    if (changes.length === 0) {
        return (
            <div className="p-12 text-center rounded-lg border-2 border-dashed border-border/20 bg-muted/10">
                <p className="text-muted-foreground font-medium italic">Aucun changement de données détecté dans les valeurs brutes.</p>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {changes.map(key => {
                const oldVal = oldValues?.[key]
                const newVal = newValues?.[key]
                const isNew = oldVal === undefined || oldVal === null
                const isDeleted = newVal === undefined || newVal === null

                return (
                    <div key={key} className="p-4 rounded-lg border border-border/40 bg-card/30 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-tight">
                                {getPropertyName(key)}
                            </span>
                        </div>
                        <div className="flex items-center gap-3 text-sm">
                            {!isNew && (
                                <div className="flex-1 p-2 rounded-xl bg-rose-500/5 text-rose-700/70 line-through decoration-rose-500/30 font-medium truncate">
                                    {typeof oldVal === 'object' ? JSON.stringify(oldVal) : String(oldVal)}
                                </div>
                            )}
                            {!isNew && !isDeleted && <ArrowRight className="h-3 w-3 text-muted-foreground/30" />}
                            {!isDeleted && (
                                <div className="flex-1 p-2 rounded-xl bg-green-500/5 text-green-700 font-bold truncate">
                                    {typeof newVal === 'object' ? JSON.stringify(newVal) : String(newVal)}
                                </div>
                            )}
                            {isDeleted && <span className="text-xs font-bold text-rose-500 uppercase">Supprimé</span>}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

function LogActionDetails({ log }: { log: AuditLog }) {
    const operation = log.operation.toUpperCase();

    if (operation === 'INSERT') {
        return (
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm uppercase tracking-widest text-green-600">Données Insérées</h4>
                    <div className="h-px flex-1 bg-green-500/20" />
                </div>
                <DataGrid data={log.new_values} color="emerald" />
            </div>
        );
    }

    if (operation === 'DELETE') {
        return (
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm uppercase tracking-widest text-rose-600">Données Supprimées</h4>
                    <div className="h-px flex-1 bg-rose-500/20" />
                </div>
                <DataGrid data={log.old_values} color="rose" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <h4 className="font-semibold text-sm uppercase tracking-widest text-amber-500">Comparaison des Changements</h4>
                <div className="h-px flex-1 bg-amber-500/20" />
            </div>
            <DiffViewer oldValues={log.old_values} newValues={log.new_values} />
        </div>
    );
}

export function AuditLogsClient({ initialLogs }: { initialLogs: AuditLog[] }) {
    const [searchTerm, setSearchTerm] = useState("")

    const filteredLogs = initialLogs.filter((log) => {
        const docName = getDocumentName(log.table_name)
        const searchStr = `${docName} ${log.table_name} ${log.operation} ${log.first_name} ${log.last_name} ${log.username} ${log.record_id}`.toLowerCase()
        return searchStr.includes(searchTerm.toLowerCase())
    })

    const getOperationBadge = (op: string) => {
        switch (op.toUpperCase()) {
            case "INSERT":
                return <Badge className="bg-green-500 hover:bg-green-600 transition-colors shadow-sm">INSERTION</Badge>
            case "UPDATE":
                return <Badge className="bg-amber-500 hover:bg-amber-600 transition-colors shadow-sm">MODIFICATION</Badge>
            case "DELETE":
                return <Badge className="bg-rose-500 hover:bg-rose-600 transition-colors shadow-sm">SUPPRESSION</Badge>
            default:
                return <Badge variant="secondary">{op}</Badge>
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-semibold tracking-tight text-primary">Journal d'Audit</h1>
                    <p className="text-muted-foreground font-medium mt-1">
                        Suivez en temps réel toutes les modifications apportées à votre système
                    </p>
                </div>
            </div>

            <Card className="border-none shadow-xl bg-card/50 backdrop-blur-sm">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-xl font-bold">Activité Récente</CardTitle>
                        <div className="relative w-80">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Rechercher par document, action, utilisateur..."
                                className="pl-10 h-11 rounded-lg bg-muted/50 border-none focus-visible:ring-primary/20"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-lg border border-border/40 overflow-hidden">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow className="hover:bg-transparent border-border/40">
                                    <TableHead className="font-bold text-foreground">Évènement</TableHead>
                                    <TableHead className="font-bold text-foreground">Utilisateur</TableHead>
                                    <TableHead className="font-bold text-foreground">Action</TableHead>
                                    <TableHead className="font-bold text-foreground">Élément concerné</TableHead>
                                    <TableHead className="text-right font-bold text-foreground text-xs uppercase tracking-widest opacity-50">Détails</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredLogs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                                            <div className="flex flex-col items-center gap-2">
                                                <History className="h-10 w-10 opacity-20" />
                                                <p className="font-medium">Aucun log trouvé dans l'historique</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredLogs.map((log) => (
                                        <TableRow key={log.id} className="hover:bg-muted/20 border-border/40 transition-colors group">
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-sm">
                                                        {format(new Date(log.changed_at), "HH:mm:ss", { locale: fr })}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground font-medium">
                                                        {format(new Date(log.changed_at), "dd/MM/yyyy", { locale: fr })}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-xs">
                                                        {log.first_name?.[0] || log.username?.[0] || "?"}
                                                    </div>
                                                    <span className="font-medium text-sm">
                                                        {log.first_name || log.username || "Système"}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>{getOperationBadge(log.operation)}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 rounded-xl bg-muted/50 group-hover:bg-background transition-colors">
                                                        {getEntityIcon(log.table_name)}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="font-semibold text-[11px] uppercase tracking-tighter text-primary/80">
                                                            {getDocumentName(log.table_name)}
                                                        </span>
                                                        <span className="font-bold text-sm truncate max-w-[200px]">
                                                            {getRecordDescription(log)}
                                                        </span>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Sheet>
                                                    <SheetTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl group-hover:opacity-100 group-hover:bg-primary/10 group-hover:text-primary transition-all">
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </SheetTrigger>
                                                    <SheetContent className="w-[600px] sm:w-[800px] max-w-full overflow-y-auto border-l-0 p-0 bg-card border border-border shadow-sm">
                                                        <div className="p-8 space-y-8">
                                                            <SheetHeader>
                                                                <div className="flex items-center gap-4 mb-2">
                                                                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                                                                        <History className="h-6 w-6 text-primary" />
                                                                    </div>
                                                                    <div>
                                                                        <SheetTitle className="text-2xl font-semibold">Action #{log.id}</SheetTitle>
                                                                        <SheetDescription className="font-medium">
                                                                            Analyse détaillée de la modification de l'enregistrement
                                                                        </SheetDescription>
                                                                    </div>
                                                                </div>
                                                            </SheetHeader>

                                                            <div className="grid grid-cols-2 gap-6 bg-muted/30 p-6 rounded-lg border border-border/40">
                                                                <div className="space-y-1">
                                                                    <span className="text-xs uppercase font-semibold text-muted-foreground tracking-widest">Utilisateur</span>
                                                                    <span className="font-bold flex items-center gap-2">
                                                                        <div className="h-2 w-2 rounded-full bg-primary" />
                                                                        {log.first_name} {log.last_name} (@{log.username})
                                                                    </span>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <span className="text-xs uppercase font-semibold text-muted-foreground tracking-widest">Horodatage</span>
                                                                    <span className="font-bold">{format(new Date(log.changed_at), "PPP p", { locale: fr })}</span>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <span className="text-xs uppercase font-semibold text-muted-foreground tracking-widest">Opération</span>
                                                                    <div>{getOperationBadge(log.operation)}</div>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <span className="text-xs uppercase font-semibold text-muted-foreground tracking-widest">Document</span>
                                                                    <span className="font-semibold text-primary uppercase text-xs tracking-tighter">
                                                                        {getDocumentName(log.table_name)}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <LogActionDetails log={log} />
                                                        </div>
                                                    </SheetContent>
                                                </Sheet>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
