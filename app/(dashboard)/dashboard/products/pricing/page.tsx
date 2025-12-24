import { Suspense } from "react"
import { redirect } from "next/navigation"
import { getUserSession } from "@/lib/auth"
import { PricingManagementClient } from "./pricing-client"

export default async function PricingManagementPage() {
  const session = await getUserSession()
  if (!session) {
    redirect("/login")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Product Pricing Management</h1>
        <p className="text-muted-foreground">Manage multi-tariff pricing for all products</p>
      </div>

      <Suspense fallback={<div>Loading...</div>}>
        <PricingManagementClient />
      </Suspense>
    </div>
  )
}
