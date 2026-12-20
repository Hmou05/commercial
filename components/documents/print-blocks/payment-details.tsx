import { formatDate, formatMoney } from "@/lib/document-print-data"
import { opt, type BlockProps } from "./shared"

/** Receipt body: amount, method, cheque/LCN details, covered invoices. */
export function PaymentDetailsBlock({ data, options }: BlockProps) {
  const payment = data.payment
  if (!payment) return null

  const showCheque = opt(options, "showChequeDetails", true) &&
    (payment.method === "cheque" || payment.method === "LCN")

  return (
    <div className="border border-black mb-8">
      <div className="bg-muted border-b border-black p-2 text-center font-bold uppercase text-sm">
        Détails du Règlement
      </div>
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-dotted border-black pb-3">
          <span className="text-sm font-bold uppercase">Montant Payé</span>
          <span className="text-2xl font-semibold font-mono">{formatMoney(payment.amount)}</span>
        </div>

        {opt(options, "showNotes", true) && payment.notes && (
          <div className="border-b border-dotted border-black pb-3">
            <span className="text-xs font-bold uppercase block mb-1">Notes / Référence</span>
            <p className="text-sm italic">{payment.notes}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 border-b border-dotted border-black pb-3">
          <div>
            <span className="text-xs font-bold uppercase block mb-1">Mode de Paiement</span>
            <span className="font-medium uppercase border border-black px-2 py-1 rounded inline-block">
              {payment.methodLabel}
            </span>
          </div>
          {opt(options, "showInvoiceAllocations", true) && payment.allocations.length > 0 && (
            <div className="text-right">
              <span className="text-xs font-bold uppercase block mb-1">
                Concerne {payment.allocations.length > 1 ? "les Factures" : "la Facture"}
              </span>
              {payment.allocations.map((a) => (
                <div key={a.invoice_id} className="leading-6">
                  <span className="font-medium">
                    {payment.invoicePrefix}-{a.invoice_number}
                  </span>
                  <span className="font-mono text-sm"> · {formatMoney(a.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {showCheque && (
          <div className="grid grid-cols-3 gap-4 border-b border-dotted border-black pb-3">
            <div>
              <span className="text-xs font-bold uppercase block mb-1">
                Date du {payment.method === "LCN" ? "LCN" : "chèque"}
              </span>
              <span className="font-medium">{formatDate(payment.chequeDate) || "—"}</span>
            </div>
            <div>
              <span className="text-xs font-bold uppercase block mb-1">Date d&apos;encaissement</span>
              <span className="font-medium">{formatDate(payment.claimingDate) || "—"}</span>
            </div>
            <div>
              <span className="text-xs font-bold uppercase block mb-1">Statut</span>
              <span className="font-medium uppercase">
                {payment.chequeStatus === "claimed"
                  ? "Encaissé"
                  : payment.chequeStatus === "cancelled"
                    ? "Annulé"
                    : "Non encaissé"}
              </span>
            </div>
          </div>
        )}

        {opt(options, "showInvoiceStatus", true) && payment.allocations.length > 0 && (
          <div className="bg-gray-50 p-3 rounded border border-black">
            {payment.allocations.map((a) => (
              <div key={a.invoice_id} className="text-xs mb-2 last:mb-0">
                <div className="flex justify-between font-semibold">
                  <span>
                    {payment.invoicePrefix}-{a.invoice_number}
                  </span>
                  <span>Montant: {formatMoney(a.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Facture:</span>
                  <span className="font-medium">{formatMoney(a.invoice_total)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Payé (à date):</span>
                  <span className="font-medium">{formatMoney(a.invoice_paid)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
