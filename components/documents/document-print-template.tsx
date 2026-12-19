"use client"

import { amountToWordsFr } from "@/lib/number-to-words-fr"

interface PrintItem {
    id: number;
    product_name: string;
    qty: number;
    price: number; // P.U. HT
    total: number; // Total HT
    ref?: string;
    tax_rate?: number;
    source_doc?: string;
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
    partnerCode?: string | null;
    items: PrintItem[];
    totalHt: number;
    totalTtc: number;
    taxRate?: number;
    taxName?: string;
    notes?: string | null;
    status?: string;
    company?: any;
    /** "full" shows Ref/PU HT/PU TTC/TVA columns, "simple" shows only Name/Qty/PU/Total */
    variant?: "full" | "simple";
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
    partnerName,
    partnerAddress,
    partnerPhone,
    partnerCode,
    items,
    totalHt,
    totalTtc,
    company,
    variant = "full",
}: DocumentPrintTemplateProps) {
    const simple = variant === "simple"
    const colCount = simple ? 4 : 7
    const taxAmount = totalTtc - totalHt
    const frenchType = typeMap[type] || type
    const formattedDate = new Date(date).toLocaleDateString("fr-FR")
    const formattedTime = new Date(date).toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' })

    return (
        <div className="print-only hidden print:flex flex-col bg-white text-black min-h-[297mm] font-serif" style={{ width: '210mm', padding: '5mm 10mm' }}>
            {/* --- TOP HEADER (LOGO & TITLE) --- */}
            <div className="flex flex-col items-center mb-6">
                <div className="flex items-center gap-6 mb-2">
                    {company?.logo_url ? (
                        <img src={company.logo_url} alt="Logo" className="h-16 object-contain" />
                    ) : (
                        <div className="flex items-center gap-2">
                            <div className="bg-[#008A45] text-white p-2 rounded font-bold text-2xl italic">H</div>
                            <div className="flex flex-col leading-tight">
                                <span className="font-bold text-xl text-[#008A45]">HAMMOU GREEN</span>
                            </div>
                        </div>
                    )}
                    <h1 className="text-3xl font-black tracking-tight text-center uppercase">
                        STE HAMMOU GREEN IRRIGATION
                    </h1>
                </div>
                <div className="w-full h-0.5 bg-black mb-1"></div>
                <h2 className="text-xl font-bold italic tracking-wide underline underline-offset-4">
                    Vente et Installation des Equipements d'Irrigation
                </h2>
            </div>

            {/* --- INFO BOXES --- */}
            <div className="grid grid-cols-2 gap-8 mb-6">
                {/* Left Box: Document Info */}
                <div className="border-[1.5px] border-black rounded-[20px] p-4 flex flex-col gap-2 bg-white h-full relative">
                    <div className="bg-gray-100 border-b border-black rounded-t-[18px] -mt-4 -mx-4 mb-2 p-2 text-center font-black uppercase text-lg">
                        {frenchType}
                    </div>
                    <div className="grid grid-cols-[100px_1fr] gap-x-2 text-[14px]">
                        <span className="font-bold">Num :</span>
                        <span className="font-medium">{number}</span>

                        <span className="font-bold">Date :</span>
                        <span className="font-medium">{formattedDate} A {formattedTime}</span>

                        <div className="col-span-2 mt-4 text-sm font-bold">
                            BL Etabli par MOHAMED
                        </div>
                    </div>
                </div>

                {/* Right Box: Client Info */}
                <div className="border-[1.5px] border-black rounded-[20px] p-4 flex flex-col gap-2 bg-white h-full">
                    <div className="grid grid-cols-[100px_1fr] gap-y-2 text-[14px]">
                        <span className="font-bold">Client :</span>
                        <span className="font-black uppercase">{partnerName}</span>

                        <span className="font-bold italic">Code :</span>
                        <span className="font-medium italic">{partnerCode || "34210001"}</span>

                        <span className="font-bold">Adresse :</span>
                        <span className="font-medium uppercase">{partnerAddress || "BIOUGRA"}</span>

                        <span className="font-bold">Tél :</span>
                        <span className="font-medium">{partnerPhone || "06.76.00.37.18"}</span>
                    </div>
                </div>
            </div>

            {/* --- ITEMS TABLE --- */}
            <div className="flex-1 mb-6">
                <table className="w-full border-collapse border border-black text-[13px]">
                    <thead>
                        <tr className="bg-white">
                            {!simple && <th className="border border-black py-1 px-2 font-bold uppercase text-center w-[10%]">Réf</th>}
                            <th className={simple
                                ? "border border-black py-1 px-2 font-bold uppercase text-center w-[58%]"
                                : "border border-black py-1 px-2 font-bold uppercase text-center w-[40%]"
                            }>Libelle</th>
                            <th className={simple
                                ? "border border-black py-1 px-2 font-bold uppercase text-center w-[12%]"
                                : "border border-black py-1 px-2 font-bold uppercase text-center w-[10%]"
                            }>Qut</th>
                            <th className={simple
                                ? "border border-black py-1 px-2 font-bold uppercase text-center w-[14%]"
                                : "border border-black py-1 px-2 font-bold uppercase text-center w-[10%]"
                            }>{simple ? "PU" : "PU HT"}</th>
                            {!simple && <th className="border border-black py-1 px-2 font-bold uppercase text-center w-[10%]">PU TTC</th>}
                            <th className={simple
                                ? "border border-black py-1 px-2 font-bold uppercase text-center w-[16%]"
                                : "border border-black py-1 px-2 font-bold uppercase text-center w-[12%]"
                            }>{simple ? "Total" : "Prix Total TTC"}</th>
                            {!simple && <th className="border border-black py-1 px-2 font-bold uppercase text-center w-[8%]">TVA</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {(() => {
                            const rows: React.ReactNode[] = [];
                            let currentDoc = "";

                            items.forEach((item, index) => {
                                if (item.source_doc && item.source_doc !== currentDoc) {
                                    rows.push(
                                        <tr key={`header-${item.source_doc}`} className="bg-gray-50 h-7">
                                            <td colSpan={colCount} className="border border-black py-1 px-4 font-black text-left uppercase text-xs">
                                                {item.source_doc}
                                            </td>
                                        </tr>
                                    );
                                    currentDoc = item.source_doc;
                                }

                                const rate = item.tax_rate || 20;
                                const prHT = Number(item.price);
                                const prTTC = prHT * (1 + rate / 100);
                                const ptTTC = item.qty * prTTC;

                                if (simple) {
                                    rows.push(
                                        <tr key={item.id || index} className="h-7">
                                            <td className="border-x border-black py-0.5 px-2 font-bold uppercase">{item.product_name}</td>
                                            <td className="border-x border-black py-0.5 px-2 text-center font-bold">{item.qty}</td>
                                            <td className="border-x border-black py-0.5 px-2 text-right">{prTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
                                            <td className="border-x border-black py-0.5 px-2 text-right font-black">{ptTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
                                        </tr>
                                    );
                                } else {
                                    rows.push(
                                        <tr key={item.id || index} className="h-7">
                                            <td className="border-x border-black py-0.5 px-2 text-center font-medium font-mono">{item.ref || ""}</td>
                                            <td className="border-x border-black py-0.5 px-2 font-bold uppercase">{item.product_name}</td>
                                            <td className="border-x border-black py-0.5 px-2 text-center font-bold">{item.qty}</td>
                                            <td className="border-x border-black py-0.5 px-2 text-right">{prHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
                                            <td className="border-x border-black py-0.5 px-2 text-right">{prTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
                                            <td className="border-x border-black py-0.5 px-2 text-right font-black">{ptTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
                                            <td className="border-x border-black py-0.5 px-2 text-center">{rate}</td>
                                        </tr>
                                    );
                                }
                            });

                            // Filler rows
                            const totalRows = rows.length;
                            for (let i = 0; i < Math.max(0, 15 - totalRows); i++) {
                                rows.push(
                                    <tr key={`filler-${i}`} className="h-7">
                                        {Array.from({ length: colCount }).map((_, c) => (
                                            <td key={c} className="border-x border-black"></td>
                                        ))}
                                    </tr>
                                );
                            }
                            return rows;
                        })()}
                    </tbody>
                </table>
            </div>

            {/* --- TOTALS BAR --- */}
            {simple ? (
                <div className="flex justify-end items-center gap-6 px-4 py-2 border-t-2 border-black font-black text-sm uppercase mb-4">
                    <span>Total</span>
                    <span className="font-bold">{totalTtc.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</span>
                </div>
            ) : (
                <div className="flex justify-between items-center px-4 py-2 border-t-2 border-black font-black text-sm uppercase mb-4">
                    <div className="flex gap-4">
                        <span>Total HT</span>
                        <span className="font-bold">{totalHt.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex gap-4">
                        <span>TVA 20%</span>
                        <span className="font-bold">{taxAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex gap-4">
                        <span>Net à Payer TTC</span>
                        <span className="font-bold">{totalTtc.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</span>
                    </div>
                </div>
            )}

            {/* --- WORDS SUMMARY --- */}
            <div className="mb-4">
                <p className="text-[14px]">
                    Arrêté le présent BL à la somme de : <span className="font-bold ">{amountToWordsFr(totalTtc)}</span>
                </p>
            </div>

            {/* --- SIGNATURE BOXES --- */}
            <div className="grid grid-cols-3 gap-6 mb-8">
                <div className="flex flex-col items-center">
                    <span className="text-[13px] font-bold italic underline mb-1">Remarque</span>
                    <div className="w-full h-24 border-[1.5px] border-black rounded-[20px]"></div>
                </div>
                <div className="flex flex-col items-center">
                    <span className="text-[13px] font-bold italic underline mb-1">Signature Magasinier</span>
                    <div className="w-full h-24 border-[1.5px] border-black rounded-[20px]"></div>
                </div>
                <div className="flex flex-col items-center">
                    <span className="text-[13px] font-bold italic underline mb-1">Signature Client</span>
                    <div className="w-full h-24 border-[1.5px] border-black rounded-[20px]"></div>
                </div>
            </div>

            {/* --- PAGE FOOTER --- */}
            <div className="mt-auto bg-gray-200 p-2 text-[10px] text-center font-black uppercase tracking-tight">
                <div className="flex flex-col gap-1">
                    <p>ADRESS: {company?.address || "DR OURTI ESSAFA BIOUGRA OUAD ESSAFA"}</p>
                    <p>TEL: {company?.phone || "0661249963"} - ICE: {company?.ice || "003666796000043"} - IF: 66216063 - PATENTE: 48846826 - RC: {company?.rc || "000255"}</p>
                </div>
            </div>
        </div>
    )
}
