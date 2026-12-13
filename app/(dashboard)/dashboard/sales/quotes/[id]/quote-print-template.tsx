"use client"

import type { Quote, QuoteItem } from "@/lib/types"
import { formatCurrency } from "@/lib/utils"
import { amountToWordsFr } from "@/lib/number-to-words-fr"

interface QuoteWithDetails extends Quote {
    customer_name: string
    customer_phone: string | null
    customer_email: string | null
    customer_address: string | null
    customer_ice: string | null
    tax_name?: string
    tax_rate?: number
}

interface QuoteItemWithDetails extends QuoteItem {
    product_name: string
}

interface QuotePrintTemplateProps {
    quote: QuoteWithDetails
    products: QuoteItemWithDetails[]
}

export function QuotePrintTemplate({ quote, products }: QuotePrintTemplateProps) {
    return (
        <div className="print-only hidden print:flex flex-col font-sans p-10 text-black bg-white min-h-[280mm]">
            {/* Header */}
            <div className="flex justify-between items-start border-b-2 border-black pb-6 mb-8">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight uppercase">DEVIS</h1>
                    <p className="text-xl font-medium mt-1">N° {quote.quote_number}</p>
                </div>
                <div className="text-right">
                    <p className="font-bold text-xl">Gestion Commerciale</p>
                    <p className="text-sm">123 Rue de l'Entreprise</p>
                    <p className="text-sm">Casablanca, Maroc</p>
                    <p className="text-sm">Tél: +212 5XX-XXXXXX</p>
                </div>
            </div>

            {/* Bill To & Info */}
            <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2">Devis Pour</h2>
                    <div className="space-y-1">
                        <p className="font-bold text-lg">{quote.customer_name}</p>
                        {quote.customer_address && <p className="text-sm whitespace-pre-wrap">{quote.customer_address}</p>}
                        {quote.customer_phone && <p className="text-sm">Tél: {quote.customer_phone}</p>}
                        {quote.customer_email && <p className="text-sm">E-mail: {quote.customer_email}</p>}
                        {quote.customer_ice && <p className="text-sm">ICE: {quote.customer_ice}</p>}
                    </div>
                </div>
                <div className="flex justify-end">
                    <table className="text-sm">
                        <tbody>
                            <tr>
                                <td className="font-bold pr-4 py-1 text-muted-foreground uppercase text-right">Date:</td>
                                <td className="py-1">{new Date(quote.date).toLocaleDateString("fr-FR")}</td>
                            </tr>
                            <tr>
                                <td className="font-bold pr-4 py-1 text-muted-foreground uppercase text-right">Valable jusqu'au:</td>
                                <td className="py-1">{new Date(new Date(quote.date).getTime() + (quote.validity_days || 30) * 24 * 60 * 60 * 1000).toLocaleDateString("fr-FR")}</td>
                            </tr>
                            <tr>
                                <td className="font-bold pr-4 py-1 text-muted-foreground uppercase text-right">Statut:</td>
                                <td className="py-1 uppercase font-bold">{quote.status === 'draft' ? 'Brouillon' : quote.status === 'accepted' ? 'Accepté' : quote.status === 'rejected' ? 'Refusé' : quote.status}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Items Table */}
            <div className="mb-8 flex-1">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b-2 border-black">
                            <th className="py-3 font-bold uppercase text-sm w-12 text-center">N°</th>
                            <th className="py-3 font-bold uppercase text-sm">Description</th>
                            <th className="py-3 font-bold uppercase text-sm text-right w-24">Prix HT</th>
                            <th className="py-3 font-bold uppercase text-sm text-right w-20">Qté</th>
                            <th className="py-3 font-bold uppercase text-sm text-right w-20">TVA</th>
                            <th className="py-3 font-bold uppercase text-sm text-right w-32">Total HT</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {products.map((item, index) => (
                            <tr key={item.id} className="align-top">
                                <td className="py-4 text-sm text-center">{index + 1}</td>
                                <td className="py-4 font-medium">{item.product_name}</td>
                                <td className="py-4 text-right tabular-nums">{item.price.toFixed(2)}</td>
                                <td className="py-4 text-right tabular-nums">{item.qty}</td>
                                <td className="py-4 text-right tabular-nums">{quote.tax_rate}%</td>
                                <td className="py-4 text-right font-bold tabular-nums">{item.total.toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Summary and Footer grouped at the bottom */}
            <div className="mt-auto space-y-6">
                <div className="border-t-2 border-black pt-4">
                    <p className="text-sm font-medium">
                        Arrêté le présent devis à la somme de :
                    </p>
                    <p className="text-base font-bold italic mt-1">
                        {amountToWordsFr(quote.total_ttc)}
                    </p>
                </div>

                <div className="flex justify-end pt-2">
                    <div className="w-80 space-y-3">
                        <div className="flex justify-between border-b pb-2">
                            <span className="font-bold text-muted-foreground uppercase text-xs">Sous-total (HT)</span>
                            <span className="font-medium">{formatCurrency(quote.total_ht)}</span>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                            <span className="font-bold text-muted-foreground uppercase text-xs">
                                {quote.tax_name ? `${quote.tax_name} (${quote.tax_rate}%)` : "TVA"}:
                            </span>
                            <span className="font-medium">
                                {formatCurrency(quote.total_ttc - quote.total_ht)}
                            </span>
                        </div>
                        <div className="flex justify-between bg-black text-white p-3 rounded">
                            <span className="font-bold uppercase tracking-wider text-sm">Montant Total (TTC)</span>
                            <span className="font-bold text-xl">{formatCurrency(quote.total_ttc)}</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="pt-12 text-center text-[10px] text-muted-foreground space-y-1">
                    <div className="border-t-2 border-border mb-4 mx-20"></div>
                    <p className="font-bold uppercase">Gestion Commerciale</p>
                    <p>Merci pour votre confiance !</p>
                    <p>Ce devis est valable pendant {quote.validity_days || 30} jours à compter de la date ci-dessus.</p>
                    <p className="italic underline">Veuillez signer et retourner pour acceptation de ce devis.</p>
                    <div className="pt-10 flex justify-around items-end h-24">
                        <div className="border-t border-dotted border-border w-48 pt-2">Signature & Cachet</div>
                        <div className="border-t border-dotted border-border w-48 pt-2">Signature du Partenaire</div>
                    </div>
                </div>
            </div>
        </div>
    )
}

