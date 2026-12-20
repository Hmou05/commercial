"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Printer, Download } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { buildPrintData } from "@/lib/document-print-data"
import { defaultTemplateSpec, type DocType, type TemplateSpec } from "@/lib/document-templates"
import { TemplateDocumentPrint } from "@/components/documents/template-document-print"
import { useDocumentPdf } from "@/hooks/use-document-pdf"

const DOC_TYPE: DocType = "purchase_payment_receipt"

interface PaymentDetailClientProps {
    payment: any
    templateSpec: TemplateSpec | null
    preparedBy: string | null
}

export function PaymentDetailClient({ payment, templateSpec, preparedBy }: PaymentDetailClientProps) {
    const [companyInfo, setCompanyInfo] = useState<any>(null)
    const componentRef = useRef<HTMLDivElement>(null)
    const { downloadPdf } = useDocumentPdf(componentRef)

    const data = buildPrintData({ docType: DOC_TYPE, row: payment }, companyInfo, preparedBy)
    const spec = templateSpec ?? defaultTemplateSpec(DOC_TYPE)

    useEffect(() => {
        async function loadSettings() {
            try {
                const response = await fetch("/api/settings?category=company")
                if (response.ok) {
                    const json = await response.json()
                    if (json.data) {
                        setCompanyInfo({
                            name: json.data.companyName,
                            address: json.data.address,
                            phone: json.data.phone,
                            ice: json.data.taxId,
                            rc: json.data.rc,
                            patente: json.data.patente,
                            logo_url: json.data.logo_url,
                            city: json.data.city
                        })
                    }
                }
            } catch (error) {
                console.error("Error loading company settings:", error)
            }
        }
        loadSettings()
    }, [])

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
                    <Button variant="outline" size="sm" onClick={() => window.print()}>
                        <Printer className="mr-2 h-4 w-4" />
                        Imprimer
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => downloadPdf(`RECU-PAIEMENT-FOURNISSEUR-${data.number}.pdf`)}>
                        <Download className="mr-2 h-4 w-4" />
                        Télécharger
                    </Button>
                </div>
            </div>

            {/* A4 Paper Container */}
            <div className="flex justify-center">
                <TemplateDocumentPrint
                    spec={spec}
                    data={data}
                    mode="inline"
                    sheetRef={componentRef}
                />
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
