"use server"

import { getDb } from "@/lib/drizzle"
import { getSession } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { customers, suppliers } from "@/drizzle/schema"
import { eq } from "drizzle-orm"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The route planner map: save (or correct) the lat/lng pin of one partner.
// Plain CRUD write — the UPDATE only fires update_timestamp() and
// audit_changes() on customers/suppliers, nothing document-related.
export async function updatePartnerCoordinates(
    kind: "customer" | "supplier",
    id: string,
    latitude: number,
    longitude: number,
): Promise<{ success: boolean; error?: string }> {
    const session = await getSession()
    if (!session) {
        return { success: false, error: "Non autorisé" }
    }

    if (typeof id !== "string" || !UUID_RE.test(id)) {
        return { success: false, error: "Identifiant invalide" }
    }

    if (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
    ) {
        return { success: false, error: "Coordonnées invalides" }
    }

    try {
        const db = getDb()
        const table = kind === "customer" ? customers : suppliers
        const updated = await db
            .update(table)
            .set({ latitude, longitude })
            .where(eq(table.id, id))
            .returning({ id: table.id })

        if (updated.length === 0) {
            return { success: false, error: "Partenaire introuvable" }
        }

        revalidatePath("/dashboard/tools")
        return { success: true }
    } catch (error) {
        console.error("updatePartnerCoordinates failed:", error)
        return { success: false, error: "Échec de l'enregistrement du point" }
    }
}
