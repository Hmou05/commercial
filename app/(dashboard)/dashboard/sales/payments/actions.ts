"use server"

import { getSession } from "@/lib/auth"
import { createPaymentFor, deletePaymentFor, salesPayments, updatePaymentFor } from "@/lib/payment-service"

export async function createPayment(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  return createPaymentFor(salesPayments, session.id, formData)
}

export async function deletePayment(id: number) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  return deletePaymentFor(salesPayments, id)
}

export async function updatePayment(id: number, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }
  return updatePaymentFor(salesPayments, id, formData)
}
