import { query } from "@/lib/db"
import { getSession, requirePermission } from "@/lib/auth"
import { TaxClient } from "./tax-client"
import { redirect } from "next/navigation"
import PageHeader from "@/components/layout/PageHeader"


async function getTaxes() {
  try {
    const taxes = await query(`SELECT * FROM tax ORDER BY rate`)
    return taxes
  } catch (error) {
    console.error("Error fetching taxes:", error)
    return []
  }
}

export default async function TaxPage() {
  const permSession = await requirePermission("manage_settings")
  const session = await getSession()
  if (!session) redirect("/login")

  const taxes = await getTaxes()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="Tax Settings" description="Manage tax rates for your products" />
      </div>

      <TaxClient initialTaxes={taxes} />
    </div>
  )
}
