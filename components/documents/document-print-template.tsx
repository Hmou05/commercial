"use client"

import { formatCurrency } from "@/lib/utils"
import { amountToWordsFr } from "@/lib/number-to-words-fr"
import { PremiumHeader } from "./premium-header"

interface PrintItem {
    id: string;
    product_name: string;
    qty: number;
    price: number; // P.U. HT
    total: number; // Total HT
    ref?: string;
    tax_rate?: number;
}

interface DocumentPrintTemplateProps {
    type: "INVOICE" | "DELIVERY NOTE" | "PURCHASE ORDER" | "QUOTE" | "RETURN"
    number: string;
    date: string;
    dueDate?: string;
    partnerName: string;
    partnerAddress?: string | null;
    partnerPhone?: string | null;
    partnerEmail?: string | null;
    partnerIce?: string | null;
    items: PrintItem[];
    totalHt: number;
    totalTtc: number;
    taxRate?: number;
    taxName?: string;
    notes?: string | null;
    status?: string;
    company?: any;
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
    company,
}: DocumentPrintTemplateProps) {
    const taxAmount = totalTtc - totalHt
    const frenchType = typeMap[type] || type

    return (
        <div className="print-only hidden print:flex flex-col bg-white font-sans text-black min-h-[297mm]" style={{ width: '210mm', padding: '10mm 15mm' }}>
            {/* --- HEADER --- */}
            <PremiumHeader
                company={company}
                client={{
                    name: partnerName,
                    address: partnerAddress || undefined,
                    phone: partnerPhone || undefined,
                    ice: partnerIce || undefined,
                }}
                partnerType={type.startsWith("PURCHASE") ? "Fournisseur" : "Client"}
            />

            {/* --- META BAR --- */}
            <div className="border-[1.5px] border-[#008A45] p-2.5 mb-5 flex justify-between items-center bg-[#F4FAF6]/50 rounded-sm">
                <div className="flex gap-10">
                    <div className="flex items-baseline gap-2">
                        <span className="font-extrabold text-[#006837] text-[13px] tracking-tight uppercase">{frenchType} N°:</span>
                        <span className="font-black text-[17px] tracking-tight">{number}</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="font-extrabold text-[#006837] text-[13px] tracking-tight uppercase">DATE:</span>
                        <span className="font-bold text-[17px]">{new Date(date).toLocaleDateString("fr-FR")}</span>
                        <span className="text-[11px] text-gray-400 font-medium">({new Date().toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' })})</span>
                    </div>
                </div>
                <div className="bg-[#008A45] text-white px-4 py-1.5 rounded-md font-black text-[14px] tracking-tight shadow-sm">
                    Page 1/1
                </div>
            </div>

            {/* Items Table */}
            <div className="mb-8 flex-1">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-[#008A45] text-white">
                            <th className="border border-[#006837] py-2 px-2 font-black uppercase text-[11px] w-[12%] text-left">Réf</th>
                            <th className="border border-[#006837] py-2 px-2 font-black uppercase text-[11px] w-[35%] text-left">Libellé</th>
                            <th className="border border-[#006837] py-2 px-2 font-black uppercase text-[11px] w-[10%] text-center">Qté</th>
                            <th className="border border-[#006837] py-2 px-2 font-black uppercase text-[11px] w-[12%] text-right">P.U. HT</th>
                            <th className="border border-[#006837] py-2 px-2 font-black uppercase text-[11px] w-[12%] text-right">P.U. TTC</th>
                            <th className="border border-[#006837] py-2 px-2 font-black uppercase text-[11px] w-[12%] text-right">PT TTC</th>
                            <th className="border border-[#006837] py-2 px-2 font-black uppercase text-[11px] w-[7%] text-center">TVA</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {items.map((item, index) => {
                            const rate = item.tax_rate || 20;
                            const priceTtc = item.price * (1 + rate / 100);
                            const totalTtcItem = item.qty * priceTtc;

                            return (
                                <tr key={item.id} className="align-middle border-b border-[#008A45]/10 hover:bg-[#F4FAF6]/20">
                                    <td className="border-x border-[#008A45]/20 py-2.5 px-2 text-[11px] font-medium text-gray-500">{item.ref || item.id.substring(0, 8)}</td>
                                    <td className="border-x border-[#008A45]/20 py-2.5 px-2 text-[12px] font-bold text-gray-900">{item.product_name}</td>
                                    <td className="border-x border-[#008A45]/20 py-2.5 px-2 text-[13px] text-center font-bold tabular-nums">{item.qty}</td>
                                    <td className="border-x border-[#008A45]/20 py-2.5 px-2 text-[12px] text-right tabular-nums">{formatCurrency(item.price).replace("MAD", "").trim()}</td>
                                    <td className="border-x border-[#008A45]/20 py-2.5 px-2 text-[12px] text-right tabular-nums text-gray-500">{formatCurrency(priceTtc).replace("MAD", "").trim()}</td>
                                    <td className="border-x border-[#008A45]/20 py-2.5 px-2 text-[13px] text-right font-black tabular-nums">
                                        {formatCurrency(totalTtcItem).replace("MAD", "").trim()}
                                    </td>
                                    <td className="border-x border-[#008A45]/20 py-2.5 px-2 text-[11px] text-center font-bold">{rate}%</td>
                                </tr>
                            );
                        })}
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
                            <span className="font-bold text-gray-600 uppercase text-[10px]">Total H.T.</span>
                            <span className="font-medium">{formatCurrency(totalHt)}</span>
                        </div>
                        {taxAmount > 0 && (
                            <div className="flex justify-between border-b pb-2">
                                <span className="font-bold text-gray-600 uppercase text-[10px]">
                                    {taxName ? `${taxName}${taxRate ? ` (${taxRate}%)` : ""}` : "Total TVA (20%)"}:
                                </span>
                                <span className="font-medium">{formatCurrency(taxAmount)}</span>
                            </div>
                        )}
                        <div className="flex justify-between bg-[#F4FAF6] text-[#006837] p-3 border-2 border-[#008A45] rounded">
                            <span className="font-bold uppercase tracking-wider text-sm">Net à Payer T.T.C.</span>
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

