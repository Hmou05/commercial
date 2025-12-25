"use client"

import { formatCurrency } from "@/lib/utils"
import { amountToWordsFr } from "@/lib/number-to-words-fr"

interface PrintItem {
    id: string
    product_name: string
    qty: number
    price: number
    total: number
}

interface DocumentPrintTemplateProps {
    type: "INVOICE" | "DELIVERY NOTE" | "PURCHASE ORDER" | "QUOTE" | "RETURN"
    number: string
    date: string
    dueDate?: string
    partnerName: string
    partnerAddress?: string | null
    partnerPhone?: string | null
    partnerEmail?: string | null
    partnerIce?: string | null
    items: PrintItem[]
    totalHt: number
    totalTtc: number
    taxRate?: number
    taxName?: string
    notes?: string | null
    status?: string
}

const typeMap: Record<string, string> = {
    "INVOICE": "FACTURE",
    "DELIVERY NOTE": "BON DE LIVRAISON",
    "PURCHASE ORDER": "BON DE COMMANDE",
    "QUOTE": "DEVIS",
    "RETURN": "BON DE RETOUR",
}

export function DocumentPrintTemplate({
    type,
    number,
    date,
    dueDate,
    partnerName,
    partnerAddress,
    partnerPhone,
    partnerEmail,
    partnerIce,
    items,
    totalHt,
    totalTtc,
    taxRate,
    taxName,
    notes,
    status,
}: DocumentPrintTemplateProps) {
    const taxAmount = totalTtc - totalHt
    const frenchType = typeMap[type] || type

    return (
        <div className="print-only hidden print:flex flex-col font-sans p-10 text-black bg-white min-h-[280mm]">
            {/* Header */}
            <div className="flex justify-between items-start border-b-2 border-black pb-6 mb-8">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight uppercase">{frenchType}</h1>
                    <p className="text-xl font-medium mt-1">N° {number}</p>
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
                    <h2 className="text-sm font-bold uppercase tracking-wider text-gray-600 mb-2">
                        {type.startsWith("PURCHASE") ? "Fournisseur" : "Client"}
                    </h2>
                    <div className="space-y-1">
                        <p className="font-bold text-lg">{partnerName}</p>
                        {partnerAddress && <p className="text-sm whitespace-pre-wrap">{partnerAddress}</p>}
                        {partnerPhone && <p className="text-sm">Tél: {partnerPhone}</p>}
                        {partnerEmail && <p className="text-sm">E-mail: {partnerEmail}</p>}
                        {partnerIce && <p className="text-sm">ICE: {partnerIce}</p>}
                    </div>
                </div>
                <div className="flex justify-end">
                    <table className="text-sm">
                        <tbody>
                            <tr>
                                <td className="font-bold pr-4 py-1 text-gray-600 uppercase text-right">Date:</td>
                                <td className="py-1">{new Date(date).toLocaleDateString("fr-FR")}</td>
                            </tr>
                            {dueDate && (
                                <tr>
                                    <td className="font-bold pr-4 py-1 text-gray-600 uppercase text-right">Échéance:</td>
                                    <td className="py-1">{new Date(dueDate).toLocaleDateString("fr-FR")}</td>
                                </tr>
                            )}
                            {status && (
                                <tr>
                                    <td className="font-bold pr-4 py-1 text-gray-600 uppercase text-right">Statut:</td>
                                    <td className="py-1 uppercase font-bold">{status === 'paid' ? 'Payé' : status === 'unpaid' ? 'Impayé' : status}</td>
                                </tr>
                            )}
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
                            {taxRate !== undefined && (
                                <th className="py-3 font-bold uppercase text-sm text-right w-20">TVA</th>
                            )}
                            <th className="py-3 font-bold uppercase text-sm text-right w-32">Total HT</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {items.map((item, index) => (
                            <tr key={item.id} className="align-top">
                                <td className="py-4 text-sm text-center">{index + 1}</td>
                                <td className="py-4 font-medium">{item.product_name}</td>
                                <td className="py-4 text-right tabular-nums">{formatCurrency(item.price).replace("MAD", "").trim()}</td>
                                <td className="py-4 text-right tabular-nums">{item.qty}</td>
                                {taxRate !== undefined && (
                                    <td className="py-4 text-right tabular-nums">{taxRate}%</td>
                                )}
                                <td className="py-4 text-right font-bold tabular-nums">
                                    {formatCurrency(item.total).replace("MAD", "").trim()}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Summary and Footer grouped at the bottom */}
            <div className="mt-auto space-y-6">
                <div className="border-t-2 border-black pt-4">
                    <p className="text-sm font-medium">
                        Arrêté la présente {frenchType.toLowerCase()} à la somme de :
                    </p>
                    <p className="text-base font-bold italic mt-1">
                        {amountToWordsFr(totalTtc)}
                    </p>
                </div>

                {notes && (
                    <div className="border-t pt-4">
                        <h3 className="text-xs font-bold uppercase text-gray-500 mb-1">Notes:</h3>
                        <p className="text-sm italic">{notes}</p>
                    </div>
                )}

                <div className="flex justify-end pt-2">
                    <div className="w-80 space-y-3">
                        <div className="flex justify-between border-b pb-2">
                            <span className="font-bold text-gray-600 uppercase text-xs">Sous-total (HT)</span>
                            <span className="font-medium">{formatCurrency(totalHt)}</span>
                        </div>
                        {taxAmount > 0 && (
                            <div className="flex justify-between border-b pb-2">
                                <span className="font-bold text-gray-600 uppercase text-xs">
                                    {taxName ? `${taxName}${taxRate ? ` (${taxRate}%)` : ""}` : "TVA"}:
                                </span>
                                <span className="font-medium">{formatCurrency(taxAmount)}</span>
                            </div>
                        )}
                        <div className="flex justify-between bg-black text-white p-3 rounded">
                            <span className="font-bold uppercase tracking-wider text-sm">Montant Total (TTC)</span>
                            <span className="font-bold text-xl">{formatCurrency(totalTtc)}</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="pt-12 text-center text-[10px] text-gray-500 space-y-1">
                    <div className="border-t-2 border-gray-100 mb-4 mx-20"></div>
                    <p className="font-bold text-gray-700 uppercase">Gestion Commerciale</p>
                    <p>Merci pour votre confiance !</p>
                    <div className="pt-10 flex justify-around items-end h-24">
                        <div className="border-t border-dotted border-gray-400 w-48 pt-2">Signature & Cachet</div>
                        <div className="border-t border-dotted border-gray-400 w-48 pt-2">Signature du Partenaire</div>
                    </div>
                </div>
            </div>
        </div>
    )
}

