"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Printer, Download } from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { useEffect, useState, useRef } from "react"
import { amountToWordsFr } from "@/lib/number-to-words-fr"
import html2canvas from "html2canvas"
import jsPDF from "jspdf"

interface PaymentDetailClientProps {
    payment: any
}

interface PaymentAllocation {
    invoice_id: number
    invoice_number: string
    amount: number
    invoice_total: number
    invoice_paid: number
}

export function PaymentDetailClient({ payment }: PaymentDetailClientProps) {
    const [companyInfo, setCompanyInfo] = useState<any>(null)
    const componentRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        async function loadSettings() {
            try {
                const response = await fetch("/api/settings?category=company")
                if (response.ok) {
                    const data = await response.json()
                    if (data.data) {
                        setCompanyInfo({
                            name: data.data.companyName,
                            address: data.data.address,
                            phone: data.data.phone,
                            ice: data.data.taxId,
                            rc: data.data.rc,
                            patente: data.data.patente,
                            logo_url: data.data.logo_url,
                            city: data.data.city || "BIOUGRA"
                        })
                    }
                }
            } catch (error) {
                console.error("Error loading company settings:", error)
            }
        }
        loadSettings()
    }, [])

    const handlePrint = () => {
        window.print()
    }

    const handleDownload = async () => {
        if (!componentRef.current) return

        try {
            const canvas = await html2canvas(componentRef.current, {
                scale: 2,
                logging: false,
                useCORS: true
            })
            const imgData = canvas.toDataURL("image/png")
            const pdf = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4"
            })
            const imgProps = pdf.getImageProperties(imgData)
            const pdfWidth = pdf.internal.pageSize.getWidth()
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width
            pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight)
            pdf.save(`RECU-PAIEMENT-FOURNISSEUR-${payment.id}.pdf`)
        } catch (error) {
            console.error("Error generating PDF:", error)
        }
    }

    return (
        <div className="space-y-6 bg-muted min-h-screen p-4 md:p-8">
            <div className="flex items-center justify-between no-print max-w-[210mm] mx-auto">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/dashboard/purchase/payments">
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <h1 className="text-xl font-bold">Détails du paiement fournisseur</h1>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handlePrint}>
                        <Printer className="mr-2 h-4 w-4" />
                        Imprimer
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleDownload}>
                        <Download className="mr-2 h-4 w-4" />
                        Télécharger
                    </Button>
                </div>
            </div>

            {/* A4 Paper Container */}
            <div className="flex justify-center">
                <div
                    ref={componentRef}
                    className="bg-white text-black font-serif shadow-2xl mx-auto print:shadow-none print:m-0 print:w-full"
                    style={{
                        width: '210mm',
                        minHeight: '297mm',
                        padding: '10mm 15mm',
                        boxSizing: 'border-box',
                        position: 'relative'
                    }}
                >
                    {/* Header */}
                    <div className="flex flex-col items-center mb-8">
                        <div className="flex items-center gap-4 mb-2">
                            {companyInfo?.logo_url && (
                                <img src={companyInfo.logo_url} alt="Logo" className="h-20 object-contain" />
                            )}
                            <div className="text-center">
                                <h1 className="text-3xl font-semibold uppercase tracking-wider">
                                    {companyInfo?.name || "STE HAMMOU GREEN IRRIGATION"}
                                </h1>
                                <p className="text-sm font-bold uppercase tracking-widest text-[#008A45]">
                                    Vente et Installation des Equipements d'Irrigation
                                </p>
                            </div>
                        </div>
                        <div className="w-full h-0.5 bg-black mt-2"></div>
                    </div>

                    {/* Receipt Title & Number */}
                    <div className="flex justify-between items-start mb-8">
                        <div className="border-[1.5px] border-black rounded-xl p-4 w-[45%]">
                            <h2 className="text-xl font-semibold uppercase text-center border-b border-black pb-2 mb-2 bg-muted rounded-t-lg -mt-4 -mx-4 pt-4">
                                REÇU DE PAIEMENT
                            </h2>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="font-bold">N° Reçu :</span>
                                    <span className="font-mono font-medium">{String(payment.id).padStart(6, '0')}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="font-bold">Date :</span>
                                    <span>{new Date(payment.created_at).toLocaleDateString("fr-FR")}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="font-bold">Heure :</span>
                                    <span>{new Date(payment.created_at).toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                            </div>
                        </div>

                        <div className="border-[1.5px] border-black rounded-xl p-4 w-[45%]">
                            <h3 className="text-sm font-semibold uppercase text-center border-b border-black pb-1 mb-2">
                                FOURNISSEUR
                            </h3>
                            <div className="space-y-1 text-sm">
                                <p className="font-bold uppercase text-lg">{payment.supplier_name}</p>
                                <p><span className="font-medium">Email:</span> {payment.supplier_email || "N/A"}</p>
                            </div>
                        </div>
                    </div>

                    {/* Payment Details Body */}
                    <div className="border border-black mb-8">
                        <div className="bg-muted border-b border-black p-2 text-center font-bold uppercase text-sm">
                            Détails du Règlement
                        </div>
                        <div className="p-4 space-y-6">

                            {/* Amounts */}
                            <div className="flex items-center justify-between border-b border-dotted border-border pb-4">
                                <span className="text-sm font-bold uppercase">Montant Payé</span>
                                <span className="text-2xl font-semibold font-mono">
                                    {formatCurrency(payment.amount)}
                                </span>
                            </div>

                            {/* Amount in Words */}
                            <div className="space-y-2 pb-4 border-b border-dotted border-border">
                                <span className="text-xs font-bold uppercase text-muted-foreground">La somme de (en toutes lettres)</span>
                                <p className="text-lg font-bold italic uppercase indent-4">
                                    {amountToWordsFr(payment.amount)}
                                </p>
                            </div>

                            {/* Payment Method */}
                            <div className="grid grid-cols-2 gap-4 pb-4 border-b border-dotted border-border">
                                <div>
                                    <span className="text-xs font-bold uppercase text-muted-foreground block mb-1">Mode de Paiement</span>
                                    <span className="font-medium uppercase border border-black px-2 py-1 rounded inline-block">
                                        {payment.method === 'card' ? 'Carte Bancaire' :
                                            payment.method === 'cheque' ? 'Chèque' :
                                                payment.method === 'LCN' ? 'LCN' :
                                                    payment.method === 'bank' ? 'Virement' :
                                                        'Espèces'}
                                    </span>
                                </div>
                                {(payment.allocations || []).length > 0 && (
                                    <div className="text-right">
                                        <span className="text-xs font-bold uppercase text-muted-foreground block mb-1">
                                            Concerne {(payment.allocations || []).length > 1 ? "les Factures" : "la Facture"}
                                        </span>
                                        {(payment.allocations || []).map((a: PaymentAllocation) => (
                                            <div key={a.invoice_id} className="leading-6">
                                                <Link
                                                    href={`/dashboard/purchase/invoices/${a.invoice_id}`}
                                                    className="font-medium hover:underline text-blue-600 print:text-black print:no-underline"
                                                >
                                                    FAP-{a.invoice_number}
                                                </Link>
                                                <span className="font-mono text-sm"> · {formatCurrency(a.amount)}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Cheque / LCN Details */}
                            {(payment.method === 'cheque' || payment.method === 'LCN') && (
                                <div className="grid grid-cols-3 gap-4 pb-4 border-b border-dotted border-border">
                                    <div>
                                        <span className="text-xs font-bold uppercase text-muted-foreground block mb-1">Date du {payment.method === 'LCN' ? 'LCN' : 'chèque'}</span>
                                        <span className="font-medium">{payment.cheque_date ? new Date(payment.cheque_date).toLocaleDateString("fr-FR") : "—"}</span>
                                    </div>
                                    <div>
                                        <span className="text-xs font-bold uppercase text-muted-foreground block mb-1">Date d'encaissement</span>
                                        <span className="font-medium">{payment.claiming_date ? new Date(payment.claiming_date).toLocaleDateString("fr-FR") : "—"}</span>
                                    </div>
                                    <div>
                                        <span className="text-xs font-bold uppercase text-muted-foreground block mb-1">Statut</span>
                                        <span className={`font-medium uppercase ${payment.cheque_status === 'claimed' ? 'text-green-600' : payment.cheque_status === 'cancelled' ? 'text-red-600' : 'text-amber-600'}`}>
                                            {payment.cheque_status === 'claimed' ? 'Encaissé' :
                                                payment.cheque_status === 'cancelled' ? 'Annulé' : 'Non encaissé'}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Reference / Notes */}
                            {payment.notes && (
                                <div>
                                    <span className="text-xs font-bold uppercase text-muted-foreground block mb-1">Notes / Référence</span>
                                    <p className="text-sm italic p-2 bg-muted border border-border rounded">
                                        {payment.notes}
                                    </p>
                                </div>
                            )}

                            {/* Invoice Status Snapshot */}
                            {(payment.allocations || []).length > 0 && (
                                <div className="bg-muted p-3 rounded border border-border mt-4">
                                    {(payment.allocations || []).map((a: PaymentAllocation) => (
                                        <div key={a.invoice_id} className="text-xs mb-2 last:mb-0">
                                            <div className="flex justify-between font-semibold">
                                                <span>FAP-{a.invoice_number}</span>
                                                <span>Montant: {formatCurrency(a.amount)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Total Facture:</span>
                                                <span className="font-medium">{formatCurrency(a.invoice_total)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Total Payé (à date):</span>
                                                <span className="font-medium">{formatCurrency(a.invoice_paid)}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Signatures */}
                    <div className="grid grid-cols-2 gap-12 mt-12 mb-12">
                        <div className="text-center">
                            <div className="mb-2 text-xs font-bold uppercase underline">Le Fournisseur</div>
                            <div className="h-24 border border-black rounded-lg"></div>
                        </div>
                        <div className="text-center">
                            <div className="mb-2 text-xs font-bold uppercase underline">Cachet & Signature</div>
                            <div className="h-24 border border-black rounded-lg relative">
                                {/* Optional: Stamp placeholder or image if available */}
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="absolute bottom-10 left-0 right-0 px-12 text-center">
                        <div className="w-full h-px bg-black mb-2"></div>
                        <p className="text-[9px] font-bold uppercase">
                            {companyInfo?.name} - {companyInfo?.address} - {companyInfo?.city}
                        </p>
                        <p className="text-[8px] font-medium text-muted-foreground uppercase mt-1">
                            RC: {companyInfo?.rc} - ICE: {companyInfo?.ice} - PATENTE: {companyInfo?.patente} - TÉL: {companyInfo?.phone}
                        </p>
                    </div>
                </div>
            </div>

            <style jsx global>{`
                @media print {
                    @page {
                        size: A4;
                        margin: 0;
                    }
                    body {
                        background: white;
                    }
                    .no-print {
                        display: none !important;
                    }
                }
            `}</style>
        </div>
    )
}
