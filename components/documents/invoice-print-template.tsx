"use client"

import React, { useMemo } from 'react';
import { Leaf, MapPin, Phone } from 'lucide-react';
import { formatCurrency } from "@/lib/utils";
import { amountToWordsFr } from "@/lib/number-to-words-fr";
import { PremiumHeader } from "./premium-header";

// --- TYPES ---
interface InvoiceItem {
    id: string;
    source_doc?: string; // BL Number
    ref?: string;
    product_name: string;
    qty: number;
    price: number; // Unit Price HT
    tax_rate: number;
}

interface CompanyInfo {
    name: string;
    sub_title: string;
    address: string;
    phone: string;
    ice: string;
    rc: string;
    patente: string;
    tax_id: string;
    rib: string;
    bank: string;
}

interface ClientInfo {
    name: string;
    code?: string;
    address?: string;
    ice?: string;
    phone?: string;
}

interface InvoiceMeta {
    number: string;
    date: string;
    time: string;
}

interface InvoicePrintTemplateProps {
    company?: Partial<CompanyInfo>;
    client: ClientInfo;
    meta: InvoiceMeta;
    items: InvoiceItem[];
    totalHt: number;
    totalTva: number;
    totalTtc: number;
}

const ITEMS_PER_PAGE = 22;

// --- COMPONENTS ---

// 1. Logo Component
const CompanyLogo = () => (
    <div className="flex items-center gap-3 text-[#008A45] mb-2">
        <div className="p-1.5 border-[2.5px] border-[#008A45] rounded-xl flex items-center justify-center bg-white">
            <Leaf size={38} strokeWidth={2.5} fill="currentColor" fillOpacity={0.1} />
        </div>
        <div className="flex flex-col">
            <h1 className="text-[28px] font-black uppercase leading-[0.9] tracking-tighter">
                HAMMOU<br />
                GREEN
            </h1>
        </div>
    </div>
);

export function InvoicePrintTemplate({
    company,
    client,
    meta,
    items,
    totalHt,
    totalTva,
    totalTtc
}: InvoicePrintTemplateProps) {

    // Default company data if not provided
    const companyData: CompanyInfo = {
        name: company?.name || "STE HAMMOU GREEN IRRIGATION",
        sub_title: company?.sub_title || "Vente et Installation des Equipements d'Irrigation",
        address: company?.address || "DOUAR OURTI ESSAFA BIOUGRA",
        phone: company?.phone || "06 61 24 99 63",
        ice: company?.ice || "003666796000043",
        rc: company?.rc || "000255",
        patente: company?.patente || "48846826",
        tax_id: company?.tax_id || "66216063",
        rib: company?.rib || "123 456 78901234567890 12",
        bank: company?.bank || "ATTIJARIWAFA BANK"
    };

    const processedData = useMemo(() => {
        // Grouping Logic for Table Rows (headers + items)
        const tableRows: Array<{ type: 'header' | 'item', data: any }> = [];
        let currentDoc = "";

        items.forEach(item => {
            // Enrichment
            const pu_ttc = item.price * (1 + item.tax_rate / 100);
            const pt_ttc = item.qty * pu_ttc;
            const enrichedItem = { ...item, pu_ttc, pt_ttc };

            if (item.source_doc && item.source_doc !== currentDoc) {
                tableRows.push({ type: 'header', data: item.source_doc });
                currentDoc = item.source_doc;
            }
            tableRows.push({ type: 'item', data: enrichedItem });
        });

        // Pagination Logic
        const pages = [];
        for (let i = 0; i < tableRows.length; i += ITEMS_PER_PAGE) {
            pages.push(tableRows.slice(i, i + ITEMS_PER_PAGE));
        }

        if (pages.length === 0) pages.push([]);

        return { pages };
    }, [items]);

    return (
        <div className="print-only hidden print:block bg-white font-sans text-black">
            {processedData.pages.map((pageRows, pageIndex) => (
                <InvoicePage
                    key={pageIndex}
                    pageIndex={pageIndex}
                    totalPages={processedData.pages.length}
                    rows={pageRows}
                    company={companyData}
                    client={client}
                    meta={meta}
                    totals={
                        pageIndex === processedData.pages.length - 1
                            ? { ht: totalHt, tva: totalTva, ttc: totalTtc }
                            : undefined
                    }
                />
            ))}
        </div>
    );
}

// 3. Single Page Component
const InvoicePage: React.FC<{
    pageIndex: number;
    totalPages: number;
    rows: any[];
    company: CompanyInfo;
    client: ClientInfo;
    meta: InvoiceMeta;
    totals?: { ht: number, tva: number, ttc: number };
}> = ({ pageIndex, totalPages, rows, company, client, meta, totals }) => {

    const emptyRowsCount = Math.max(0, ITEMS_PER_PAGE - rows.length);

    return (
        <div
            className="mx-auto relative flex flex-col bg-white"
            style={{ width: '210mm', height: '297mm', padding: '10mm 15mm', pageBreakAfter: 'always' }}
        >
            {/* --- HEADER (First Page Only) --- */}
            {pageIndex === 0 && (
                <PremiumHeader company={company} client={client} />
            )}

            {/* --- META BAR --- */}
            <div className="border-2 border-green-800 p-2 mb-4 flex justify-between items-center bg-green-50/50">
                <div className="flex gap-8">
                    <div>
                        <span className="font-bold text-green-900 mr-2 text-xs">FACTURE N°:</span>
                        <span className="font-mono text-base font-bold">{meta.number}</span>
                    </div>
                    <div>
                        <span className="font-bold text-green-900 mr-2 text-xs">DATE:</span>
                        <span className="font-mono text-base">{meta.date}</span>
                        <span className="text-[10px] text-gray-500 ml-2">({meta.time})</span>
                    </div>
                </div>
                <div className="font-bold text-xs bg-green-700 text-white px-3 py-1 rounded">
                    Page {pageIndex + 1}/{totalPages}
                </div>
            </div>

            {/* --- TABLE --- */}
            <div className="flex-grow">
                <table className="w-full text-[10px] border-collapse">
                    <thead>
                        <tr className="bg-green-700 text-white">
                            <th className="border border-green-800 p-1 w-[12%] text-left">Réf</th>
                            <th className="border border-green-800 p-1 w-[33%] text-left">Libellé</th>
                            <th className="border border-green-800 p-1 w-[8%] text-center">Qté</th>
                            <th className="border border-green-800 p-1 w-[12%] text-right">P.U. HT</th>
                            <th className="border border-green-800 p-1 w-[12%] text-right">P.U. TTC</th>
                            <th className="border border-green-800 p-1 w-[15%] text-right">PT TTC</th>
                            <th className="border border-green-800 p-1 w-[8%] text-center">TVA</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, idx) => {
                            if (row.type === 'header') {
                                return (
                                    <tr key={`h-${idx}`} className="bg-green-50">
                                        <td colSpan={7} className="border border-green-800 p-1.5 font-bold text-green-900 text-left pl-4">
                                            {row.data}
                                        </td>
                                    </tr>
                                );
                            }
                            const item = row.data;
                            return (
                                <tr key={item.id} className="odd:bg-white even:bg-green-50/20">
                                    <td className="border-x border-b border-green-900/30 p-1 text-left">{item.ref || item.product_id.substring(0, 8)}</td>
                                    <td className="border-x border-b border-green-900/30 p-1 text-left truncate max-w-[200px]">{item.product_name}</td>
                                    <td className="border-x border-b border-green-900/30 p-1 text-center font-medium">{item.qty}</td>
                                    <td className="border-x border-b border-green-900/30 p-1 text-right">{formatCurrency(item.price).replace('MAD', '').trim()}</td>
                                    <td className="border-x border-b border-green-900/30 p-1 text-right text-gray-500">{formatCurrency(item.pu_ttc).replace('MAD', '').trim()}</td>
                                    <td className="border-x border-b border-green-900/30 p-1 text-right font-bold">{formatCurrency(item.pt_ttc).replace('MAD', '').trim()}</td>
                                    <td className="border-x border-b border-green-900/30 p-1 text-center">{item.tax_rate}%</td>
                                </tr>
                            );
                        })}
                        {/* Empty Rows Filler */}
                        {Array.from({ length: emptyRowsCount }).map((_, i) => (
                            <tr key={`empty-${i}`}>
                                <td className="border-x border-b border-green-900/10 p-1 text-transparent select-none">.</td>
                                <td className="border-x border-b border-green-900/10 p-1"></td>
                                <td className="border-x border-b border-green-900/10 p-1"></td>
                                <td className="border-x border-b border-green-900/10 p-1"></td>
                                <td className="border-x border-b border-green-900/10 p-1"></td>
                                <td className="border-x border-b border-green-900/10 p-1"></td>
                                <td className="border-x border-b border-green-900/10 p-1"></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* --- TOTALS FOOTER --- */}
            {totals && (
                <div className="mt-4 mb-6">
                    <div className="border-b-2 border-green-800 pb-2 mb-4 font-bold italic text-[11px] text-gray-700">
                        Arrêtée la présente facture à la somme de: <span className="uppercase text-green-900">
                            {amountToWordsFr(totals.ttc)}
                        </span>
                    </div>

                    <div className="flex justify-between items-start text-[10px]">
                        {/* TAX BREAKDOWN */}
                        <table className="w-[45%] border-collapse">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border border-green-800 p-1">Base HT</th>
                                    <th className="border border-green-800 p-1">Taux</th>
                                    <th className="border border-green-800 p-1">Montant TVA</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className="border border-green-800 p-1 text-center">{formatCurrency(totals.ht).replace('MAD', '').trim()}</td>
                                    <td className="border border-green-800 p-1 text-center">20%</td>
                                    <td className="border border-green-800 p-1 text-center">{formatCurrency(totals.tva).replace('MAD', '').trim()}</td>
                                </tr>
                                <tr className="font-bold bg-green-50">
                                    <td className="border border-green-800 p-1 text-center">TOTAL</td>
                                    <td className="border border-green-800 p-1 text-center">-</td>
                                    <td className="border border-green-800 p-1 text-center">{formatCurrency(totals.tva).replace('MAD', '').trim()}</td>
                                </tr>
                            </tbody>
                        </table>

                        {/* FINAL TOTALS */}
                        <table className="w-[40%] border-collapse">
                            <tbody>
                                <tr>
                                    <td className="border border-green-800 p-2 bg-gray-50 font-bold">Total H.T.</td>
                                    <td className="border border-green-800 p-2 text-right font-bold">{formatCurrency(totals.ht)}</td>
                                </tr>
                                <tr>
                                    <td className="border border-green-800 p-2 bg-gray-50 font-bold">Total TVA (20%)</td>
                                    <td className="border border-green-800 p-2 text-right font-bold">{formatCurrency(totals.tva)}</td>
                                </tr>
                                <tr className="bg-green-100 text-green-900 border-2 border-green-800">
                                    <td className="p-2 font-bold text-xs">Net à Payer T.T.C.</td>
                                    <td className="p-2 text-right font-bold text-base">{formatCurrency(totals.ttc)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* --- FIXED LEGAL FOOTER --- */}
            <div className="mt-auto pt-2 border-t border-green-900 text-center text-[8px] text-gray-600 leading-tight">
                <p className="font-bold text-green-900">{company.name}</p>
                <p>ICE: {company.ice} - IF: {company.tax_id} - RC: {company.rc} - Patente: {company.patente}</p>
                <p>Adresse: {company.address}</p>
                <p>RIB: {company.rib} ({company.bank})</p>
            </div>

        </div>
    );
};
