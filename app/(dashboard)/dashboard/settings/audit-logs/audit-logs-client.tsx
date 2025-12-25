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
import { Search, Eye, History } from "lucide-react"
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
    record_id: string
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
    sales_delivery_notes: "Bon de Livraison (Vente)",
    sales_delivery_note_items: "Ligne BL (Vente)",
    sales_invoices: "Facture (Vente)",
    sales_invoice_items: "Ligne Facture (Vente)",
    sales_returns: "Retour (Vente)",
    purchase_orders: "Commande d'achat",
    purchase_delivery_notes: "Bon de Réception",
    purchase_invoices: "Facture d'achat",
    customer_payments: "Paiement Client",
    supplier_payments: "Paiement Fournisseur",
    appuser: "Utilisateur",
}

const PROPERTY_MAP: Record<string, string> = {
    // Général
    id: "ID",
    name: "Nom",
    description: "Description",
    status: "Statut",
    created_at: "Date de création",
    updated_at: "Date de mise à jour",
    created_by: "Créé par",
    updated_by: "Modifié par",

    // Articles / Stock
    title: "Titre",
    sku: "Référence SKU",
    barcode: "Code-barres",
    qty: "Quantité",
    min_qty: "Quantité min.",
    buy_price_ht: "Prix d'achat HT",
    buy_price_ttc: "Prix d'achat TTC",
    sell_price: "Prix de vente",
    tax_rate: "Taux TVA (%)",
    category_id: "ID Catégorie",
    product_id: "ID Article",
    warehouse_id: "ID Entrepôt",
    stock_alert: "Alerte Stock",
    warehouse_name: "Entrepôt",
    product_name: "Article",

    // Personnes / Entreprises
    first_name: "Prénom",
    last_name: "Nom",
    email: "Email",
    phone: "Téléphone",
    address: "Adresse",
    city: "Ville",
    country: "Pays",
    postal_code: "Code Postal",
    company_name: "Entreprise",
    ice: "ICE",
    if_number: "IF",
    rc: "RC",
    cnss: "CNSS",

    // Documents
    quote_number: "N° Devis",
    invoice_number: "N° Facture",
    delivery_note_number: "N° Bon Livraison",
    order_number: "N° Commande",
    total_ht: "Total HT",
    total_tva: "Total TVA",
    total_ttc: "Total TTC",
    discount_amount: "Remise",
    discount_rate: "Taux remise (%)",
    subtotal: "Sous-total",
    notes: "Commentaires",
    valid_until: "Valide jusqu'au",
    issue_date: "Date d'émission",
    due_date: "Date d'échéance",
    customer_id: "ID Client",
    supplier_id: "ID Fournisseur",
    payment_method: "Mode de paiement",
    payment_status: "Statut paiement",

    // Lignes de documents
    unit_price: "Prix unitaire",
    quantity: "Quantité",
    product_sku: "SKU Article",
    product_title: "Titre Article",
    line_total: "Total ligne",
}

function getPropertyName(prop: string) {
    return PROPERTY_MAP[prop] || prop
}

function getDocumentName(tableName: string) {
    return TABLE_MAP[tableName] || tableName
}

function DataGrid({ data, color }: { data: any, color: 'emerald' | 'rose' }) {
    if (!data) return null;
    const keys = Object.keys(data).sort();

    return (
        <div className="rounded-3xl border border-border/40 overflow-hidden bg-card/50 backdrop-blur-md shadow-inner">
            <div className={`grid grid-cols-12 bg-${color}-500/5 border-b border-border/40 py-4 px-6 text-[10px] font-black uppercase tracking-widest text-${color}-600`}>
                <div className="col-span-4">Champ / Propriété</div>
                <div className="col-span-8">Valeur</div>
            </div>
            <div className="divide-y divide-border/20">
                {keys.map(key => (
                    <div key={key} className="grid grid-cols-12 py-4 px-6 items-start hover:bg-muted/30 transition-all group">
                        <div className="col-span-4 mt-1">
                            <span className="font-bold text-xs text-primary truncate block">{getPropertyName(key)}</span>
                            <span className="text-[10px] text-muted-foreground/50 font-mono">{key}</span>
                        </div>
                        <div className="col-span-8">
                            <div className={`p-3 rounded-2xl bg-${color}-500/5 text-${color}-700 border border-${color}-500/10 font-mono text-[11px] break-all leading-relaxed`}>
                                {typeof data[key] === 'object' ? JSON.stringify(data[key], null, 2) : String(data[key])}
                            </div>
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
            <div className="p-12 text-center rounded-3xl border-2 border-dashed border-border/20 bg-muted/10">
                <p className="text-muted-foreground font-medium italic">Aucun changement de données détecté dans les valeurs brutes.</p>
            </div>
        )
    }

    return (
        <div className="rounded-3xl border border-border/40 overflow-hidden bg-card/50 backdrop-blur-md shadow-inner">
            <div className="grid grid-cols-12 bg-muted/50 border-b border-border/40 py-4 px-6 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                <div className="col-span-4">Champ / Propriété</div>
                <div className="col-span-4">Ancienne Valeur</div>
                <div className="col-span-4">Nouvelle Valeur</div>
            </div>
            <div className="divide-y divide-border/20">
                {changes.map(key => {
                    const oldVal = oldValues?.[key]
                    const newVal = newValues?.[key]
                    const isNew = oldVal === undefined || oldVal === null
                    const isDeleted = newVal === undefined || newVal === null

                    return (
                        <div key={key} className="grid grid-cols-12 py-5 px-6 items-start hover:bg-muted/30 transition-all group">
                            <div className="col-span-4">
                                <span className="font-bold text-xs text-primary truncate block">{getPropertyName(key)}</span>
                                <span className="text-[10px] text-muted-foreground/50 font-mono">{key}</span>
                            </div>

                            <div className="col-span-4 pr-4">
                                {isNew ? (
                                    <span className="text-[10px] font-bold text-muted-foreground/30 italic uppercase tracking-widest">Néant</span>
                                ) : (
                                    <div className="p-2 rounded-xl bg-rose-500/5 text-rose-700 border border-rose-500/10 font-mono text-[10px] break-all">
                                        {typeof oldVal === 'object' ? JSON.stringify(oldVal) : String(oldVal)}
                                    </div>
                                )}
                            </div>

                            <div className="col-span-4 pl-4">
                                {isDeleted ? (
                                    <span className="text-[10px] font-bold text-rose-500/40 italic uppercase tracking-widest">Supprimé</span>
                                ) : (
                                    <div className="p-2 rounded-xl bg-emerald-500/5 text-emerald-700 border border-emerald-500/10 font-mono text-[10px] font-bold break-all">
                                        {typeof newVal === 'object' ? JSON.stringify(newVal) : String(newVal)}
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function LogActionDetails({ log }: { log: AuditLog }) {
    const operation = log.operation.toUpperCase();

    if (operation === 'INSERT') {
        return (
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <h4 className="font-black text-sm uppercase tracking-widest text-emerald-600">Données Insérées</h4>
                    <div className="h-px flex-1 bg-emerald-500/20" />
                </div>
                <DataGrid data={log.new_values} color="emerald" />
            </div>
        );
    }

    if (operation === 'DELETE') {
        return (
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <h4 className="font-black text-sm uppercase tracking-widest text-rose-600">Données Supprimées</h4>
                    <div className="h-px flex-1 bg-rose-500/20" />
                </div>
                <DataGrid data={log.old_values} color="rose" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <h4 className="font-black text-sm uppercase tracking-widest text-amber-500">Comparaison des Changements</h4>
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
                return <Badge className="bg-emerald-500 hover:bg-emerald-600 transition-colors shadow-sm">INSERTION</Badge>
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
                    <h1 className="text-3xl font-black tracking-tight text-primary">Journal d'Audit</h1>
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
                                className="pl-10 h-11 rounded-2xl bg-muted/50 border-none focus-visible:ring-primary/20"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-2xl border border-border/40 overflow-hidden">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow className="hover:bg-transparent border-border/40">
                                    <TableHead className="font-bold text-foreground">Date & Heure</TableHead>
                                    <TableHead className="font-bold text-foreground">Utilisateur</TableHead>
                                    <TableHead className="font-bold text-foreground">Opération</TableHead>
                                    <TableHead className="font-bold text-foreground">Document</TableHead>
                                    <TableHead className="font-bold text-foreground">ID Enregistrement</TableHead>
                                    <TableHead className="text-right font-bold text-foreground">Actions</TableHead>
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
                                            <TableCell className="font-medium text-sm">
                                                {format(new Date(log.changed_at), "dd/MM/yyyy HH:mm:ss", { locale: fr })}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center font-bold text-primary text-xs uppercase">
                                                        {log.first_name?.[0] || log.username?.[0] || "?"}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-sm">
                                                            {log.first_name && log.last_name
                                                                ? `${log.first_name} ${log.last_name}`
                                                                : log.username || "Système"}
                                                        </span>
                                                        <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                                                            @{log.username || "system"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>{getOperationBadge(log.operation)}</TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="font-bold text-[10px] px-3 py-0.5 rounded-full bg-muted/60 text-muted-foreground uppercase tracking-widest border-none">
                                                    {getDocumentName(log.table_name)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-mono text-[10px] text-muted-foreground/60 truncate max-w-[120px]">
                                                {log.record_id}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Sheet>
                                                    <SheetTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl opacity-0 group-hover:opacity-100 group-hover:bg-primary/10 group-hover:text-primary transition-all">
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </SheetTrigger>
                                                    <SheetContent className="w-[600px] sm:w-[800px] max-w-full overflow-y-auto border-l-0 p-0 glass">
                                                        <div className="p-8 space-y-8">
                                                            <SheetHeader>
                                                                <div className="flex items-center gap-4 mb-2">
                                                                    <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                                                                        <History className="h-6 w-6 text-primary" />
                                                                    </div>
                                                                    <div>
                                                                        <SheetTitle className="text-2xl font-black">Action #{log.id}</SheetTitle>
                                                                        <SheetDescription className="font-medium">
                                                                            Analyse détaillée de la modification de l'enregistrement
                                                                        </SheetDescription>
                                                                    </div>
                                                                </div>
                                                            </SheetHeader>

                                                            <div className="grid grid-cols-2 gap-6 bg-muted/30 p-6 rounded-3xl border border-border/40">
                                                                <div className="space-y-1">
                                                                    <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Utilisateur</span>
                                                                    <span className="font-bold flex items-center gap-2">
                                                                        <div className="h-2 w-2 rounded-full bg-primary" />
                                                                        {log.first_name} {log.last_name} (@{log.username})
                                                                    </span>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Horodatage</span>
                                                                    <span className="font-bold">{format(new Date(log.changed_at), "PPP p", { locale: fr })}</span>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Opération</span>
                                                                    <div>{getOperationBadge(log.operation)}</div>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Document</span>
                                                                    <span className="font-black text-primary uppercase text-xs tracking-tighter">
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
