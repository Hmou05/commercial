"use client"

import { Check, CreditCard, Banknote, Landmark, Calendar, User, FileText, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"

interface PaymentDetailClientProps {
    payment: any
}

export function PaymentDetailClient({ payment }: PaymentDetailClientProps) {
    const isCheque = payment.method?.toLowerCase() === "cheque"
    const isCash = payment.method?.toLowerCase() === "cash"
    const isCard = payment.method?.toLowerCase() === "card"
    const isTransfer = payment.method?.toLowerCase() === "bank"

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4 animate-in fade-in slide-in-from-left-4 duration-500">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/dashboard/sales/payments">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div>
                    <h1 className="text-2xl font-bold">Payment Details</h1>
                    <p className="text-muted-foreground">
                        Received on {new Date(payment.created_at).toLocaleDateString()}
                    </p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Payment visualization */}
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    {isCheque ? (
                        <div
                            className="relative w-full aspect-[21/9] bg-[#f9f7dc] border-2 border-amber-200 rounded-lg p-6 shadow-xl flex flex-col justify-between overflow-hidden transition-all duration-1000 ease-out transform"
                        >
                            {/* Decorative patterns */}
                            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-100 opacity-20 rounded-full -mr-16 -mt-16" />
                            <div className="absolute bottom-4 left-1/4 w-1/2 h-[1px] bg-amber-300 opacity-50" />

                            <div className="flex justify-between items-start">
                                <div className="space-y-1">
                                    <h3 className="text-sm font-serif italic text-amber-800 uppercase tracking-widest">Bank Cheque</h3>
                                    <p className="text-[10px] text-amber-700 font-mono">{payment.notes || "CHQ-XXXXXXXX"}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-amber-700 uppercase font-bold">Date</p>
                                    <p className="text-sm font-serif border-b border-amber-400 min-w-[100px]">
                                        {new Date(payment.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 mt-4">
                                <span className="text-xs uppercase font-bold text-amber-800">Pay to the order of</span>
                                <span className="flex-1 border-b border-dotted border-amber-900 pb-1 text-lg font-serif italic">
                                    Commercial Management System
                                </span>
                            </div>

                            <div className="flex justify-between items-end gap-2 mt-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] uppercase font-bold text-amber-800 whitespace-nowrap">Amount in words</span>
                                        <span className="flex-1 border-b border-amber-400 italic text-sm text-amber-900">
                                            {payment.amount.toLocaleString()} MAD Total
                                        </span>
                                    </div>
                                </div>
                                <div className="bg-white border-2 border-amber-300 px-4 py-2 rounded font-mono font-bold text-lg shadow-inner">
                                    {formatCurrency(payment.amount)}
                                </div>
                            </div>

                            <div className="flex justify-between items-end mt-4">
                                <div className="font-mono text-[11px] text-amber-800 tracking-[0.2em]">
                                    ⑈ 123456789 ⑈ 0000000000 ⑈ 000
                                </div>
                                <div className="text-center">
                                    <p className="text-[8px] uppercase text-amber-700 mb-1">Signature</p>
                                    <div className="w-24 border-b border-amber-800 h-6 italic text-sm font-serif pt-1">
                                        {payment.customer_name}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div
                            className="relative w-full aspect-[21/9] bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl p-6 shadow-2xl overflow-hidden border border-slate-700 transition-all duration-500"
                        >
                            {/* Card Decoration */}
                            <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
                            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />

                            <div className="h-full flex flex-col justify-between relative z-10">
                                <div className="flex justify-between items-center">
                                    <div className="h-10 w-14 bg-slate-700/50 rounded flex items-center justify-center border border-slate-600 backdrop-blur-sm">
                                        {isCash ? <Banknote className="text-green-400 h-6 w-6" /> :
                                            isCard ? <CreditCard className="text-blue-400 h-6 w-6" /> :
                                                <Landmark className="text-purple-400 h-6 w-6" />}
                                    </div>
                                    <h2 className="text-slate-400 uppercase tracking-[0.3em] text-[10px] font-bold">
                                        DIGITAL TRANSACTION
                                    </h2>
                                </div>

                                <div className="space-y-1">
                                    <p className="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Transaction Amount</p>
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                                            {payment.amount.toLocaleString()}
                                        </span>
                                        <span className="text-slate-400 font-medium">MAD</span>
                                    </div>
                                </div>

                                <div className="flex justify-between items-end">
                                    <div className="space-y-1">
                                        <p className="text-slate-500 text-[8px] uppercase font-bold">Processed By</p>
                                        <p className="text-white text-xs font-mono tracking-wider">{payment.created_by_name || "SYSTEM"}</p>
                                    </div>
                                    <div className="text-right space-y-1">
                                        <p className="text-slate-500 text-[8px] uppercase font-bold">Payment Method</p>
                                        <p className="text-white text-xs font-bold uppercase tracking-widest">
                                            {isCash ? "CASH FLOW" : isCard ? "CREDIT CARD" : "BANK TRANSFER"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Transaction Animation overlay */}
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-12 translate-x-[-200%] animate-[shimmer_3s_infinite]" />
                        </div>
                    )}

                    <Card className="bg-slate-50/50 border-slate-200">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm text-slate-500 uppercase tracking-wider">Transaction Summary</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-white rounded-lg border border-slate-100 shadow-sm">
                                    <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">Status</p>
                                    <div className="flex items-center gap-2 text-green-600">
                                        <Check className="h-4 w-4" />
                                        <span className="font-bold">COMPLETED</span>
                                    </div>
                                </div>
                                <div className="p-3 bg-white rounded-lg border border-slate-100 shadow-sm">
                                    <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">Reference</p>
                                    <span className="font-mono text-xs font-medium">{payment.id.slice(0, 8).toUpperCase()}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Info detail cards */}
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-700">
                    <Card className="overflow-hidden border-slate-200 shadow-lg">
                        <CardHeader className="bg-slate-50 border-b border-slate-200">
                            <CardTitle className="text-base flex items-center gap-2">
                                <User className="h-4 w-4 text-slate-500" />
                                Entity Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            <div className="grid grid-cols-[100px_1fr] items-center gap-4">
                                <span className="text-slate-400 text-sm font-medium">Customer</span>
                                <span className="font-semibold text-slate-900">{payment.customer_name}</span>
                            </div>
                            <div className="grid grid-cols-[100px_1fr] items-center gap-4">
                                <span className="text-slate-400 text-sm font-medium">Email</span>
                                <span className="text-sm text-slate-600">{payment.customer_email || "N/A"}</span>
                            </div>
                            <div className="grid grid-cols-[100px_1fr] items-start gap-4 pt-2 border-t border-slate-100">
                                <span className="text-slate-400 text-sm font-medium pt-1">Reference</span>
                                <p className="text-sm text-slate-600 leading-relaxed italic border-l-2 border-amber-200 pl-3">
                                    {payment.notes || "No additional notes provided for this transaction."}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="overflow-hidden border-slate-200 shadow-lg">
                        <CardHeader className="bg-slate-50 border-b border-slate-200">
                            <CardTitle className="text-base flex items-center gap-2">
                                <FileText className="h-4 w-4 text-slate-500" />
                                Linked Invoice
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            <div className="flex justify-between items-center">
                                <div className="space-y-1">
                                    <p className="text-[10px] text-slate-400 uppercase font-bold">Invoice Ref</p>
                                    <Link
                                        href={`/dashboard/sales/invoices/${payment.invoice_id}`}
                                        className="text-lg font-bold text-blue-600 hover:text-blue-800 transition-colors"
                                    >
                                        INV-{payment.invoice_number}
                                    </Link>
                                </div>
                                <div className="text-right space-y-1">
                                    <p className="text-[10px] text-slate-400 uppercase font-bold">Total Amount</p>
                                    <p className="text-lg font-bold text-slate-900">{formatCurrency(payment.invoice_total)}</p>
                                </div>
                            </div>

                            <div className="pt-4 space-y-2">
                                <div className="flex justify-between text-xs">
                                    <span className="text-slate-500">Invoice Progress</span>
                                    <span className="text-slate-900 font-medium">
                                        {Math.min(100, Math.round((Number(payment.invoice_paid) / Number(payment.invoice_total)) * 100))}% Paid
                                    </span>
                                </div>
                                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-blue-500 rounded-full transition-all duration-1000 ease-out"
                                        style={{ width: `${Math.min(100, (Number(payment.invoice_paid) / Number(payment.invoice_total)) * 100)}%` }}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <style jsx global>{`
        @keyframes shimmer {
          0% { transform: translateX(-150%) skewX(12deg); }
          100% { transform: translateX(250%) skewX(12deg); }
        }
      `}</style>
        </div>
    )
}
