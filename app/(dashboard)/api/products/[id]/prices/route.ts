import { type NextRequest, NextResponse } from "next/server"
import { getUserSession } from "@/lib/auth"
import { getProductPrices } from "@/lib/pricing-service"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getUserSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: idStr } = await params
    const id = Number(idStr)
    const prices = await getProductPrices(id)

    return NextResponse.json({ success: true, data: prices })
  } catch (error) {
    console.error("Error fetching product prices:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch product prices" }, { status: 500 })
  }
}
