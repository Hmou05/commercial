import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Revalidate common paths
    const paths = [
      "/dashboard",
      "/dashboard/sales",
      "/dashboard/purchasing",
      "/dashboard/inventory",
      "/dashboard/reports",
    ]

    paths.forEach((path) => {
      try {
        revalidatePath(path)
      } catch (e) {
        console.log(`Could not revalidate ${path}`)
      }
    })

    return NextResponse.json({ success: true, message: "Cache cleared" })
  } catch (error) {
    console.error("Error clearing cache:", error)
    return NextResponse.json({ error: "Failed to clear cache" }, { status: 500 })
  }
}
