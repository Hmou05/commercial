import { NextResponse } from "next/server"
import { asc } from "drizzle-orm"
import { getDb } from "@/lib/drizzle"
import { warehouses } from "@/drizzle/schema"
import { getSession } from "@/lib/auth"

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const result = await getDb()
      .select({ id: warehouses.id, name: warehouses.name, address: warehouses.location })
      .from(warehouses)
      .orderBy(asc(warehouses.name))
    return NextResponse.json(result)
  } catch (error) {
    console.error("Error fetching warehouses:", error)
    return NextResponse.json({ error: "Failed to fetch warehouses" }, { status: 500 })
  }
}
