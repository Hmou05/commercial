import { query } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { PromotionsClient } from "./promotions-client"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

async function getPromotions() {
  try {
    const promotions = await query(`SELECT * FROM Promotion WHERE is_active = true ORDER BY created_at DESC`)
    return promotions
  } catch (error) {
    console.error("Error fetching promotions:", error)
    return []
  }
}

export default async function PromotionsPage() {
  const session = await getSession()
  if (!session) return null

  const promotions = await getPromotions()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="Promotions" description="Manage discounts and promotional campaigns" />
        <Link href="/dashboard/promotions/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Promotion
          </Button>
        </Link>
      </div>

      <PromotionsClient initialPromotions={promotions} />
    </div>
  )
}
