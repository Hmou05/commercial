"use server"

import { getSession } from "@/lib/auth"
import { createPaymentFor, deletePaymentFor, purchasePayments, updatePaymentFor } from "@/lib/payment-service"

export async function createSupplierPayment(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  return createPaymentFor(purchasePayments, session.id, formData)
}

export async function deleteSupplierPayment(id: number) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  return deletePaymentFor(purchasePayments, id)
}

export async function updateSupplierPayment(id: number, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  return updatePaymentFor(purchasePayments, id, formData)
}
