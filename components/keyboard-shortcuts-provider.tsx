"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export function KeyboardShortcutsProvider() {
  const router = useRouter()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return
      }

      if (e.ctrlKey && e.shiftKey && e.key === "N") {
        e.preventDefault()
        const notificationBell = document.querySelector("[data-notification-bell]")
        if (notificationBell instanceof HTMLElement) {
          notificationBell.click()
        }
        return
      }

      // Alt+I - New Invoice
      if (e.altKey && e.key === "i") {
        e.preventDefault()
        router.push("/dashboard/sales/invoices/new")
      }

      // Alt+Q - New Quote
      if (e.altKey && e.key === "q") {
        e.preventDefault()
        router.push("/dashboard/sales/quotes/new")
      }

      // Alt+P - New Purchase Order
      if (e.altKey && e.key === "p") {
        e.preventDefault()
        router.push("/dashboard/purchase/orders/new")
      }

      // Alt+N - New Product
      if (e.altKey && e.key === "n") {
        e.preventDefault()
        router.push("/dashboard/products/new")
      }

      // Alt+C - New Customer
      if (e.altKey && e.key === "c") {
        e.preventDefault()
        router.push("/dashboard/contacts/customers/new")
      }

      // Alt+S - New Supplier
      if (e.altKey && e.key === "s") {
        e.preventDefault()
        router.push("/dashboard/contacts/suppliers/new")
      }

      // G then D - Go to Dashboard
      if (e.key === "g" && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const handleSecondKey = (e2: KeyboardEvent) => {
          if (e2.key === "d") {
            e2.preventDefault()
            router.push("/dashboard")
          }
          document.removeEventListener("keydown", handleSecondKey)
        }
        document.addEventListener("keydown", handleSecondKey)
        setTimeout(() => {
          document.removeEventListener("keydown", handleSecondKey)
        }, 1000)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [router])

  return null
}
