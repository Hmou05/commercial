"use server"

import { revalidatePath } from "next/cache"
import { query, queryOne, withTransaction } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function createWarehouse(formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const location = formData.get("location") as string

  try {
    await query(
      `
      INSERT INTO warehouses (name, location, created_by)
      VALUES ($1, $2, $3)
    `,
      [name, location, session.id],
    )

    return { success: true }
  } catch (error) {
    console.error("Create warehouse error:", error)
    return { success: false, error: "Failed to create warehouse" }
  }
}

export async function updateWarehouse(id: string, formData: FormData) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  const name = formData.get("name") as string
  const location = formData.get("location") as string

  try {
    await query(
      `
      UPDATE warehouses 
      SET name = $1, location = $2, updated_by = $3, updated_at = NOW()
      WHERE id = $4
    `,
      [name, location, session.id, id],
    )

    return { success: true }
  } catch (error) {
    console.error("Update warehouse error:", error)
    return { success: false, error: "Failed to update warehouse" }
  }
}

// A warehouse may be deleted only when nothing is stored in it: any real
// quantity blocks the delete, and the zero-quantity stock rows (created by
// the product-init trigger for every product Ã— warehouse) are purged first
// since they would otherwise keep the foreign key alive.
export async function deleteWarehouse(id: string) {
  const session = await getSession()
  if (!session) {
    return { success: false, error: "Unauthorized" }
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { success: false, error: "Entrepôt invalide." }
  }

  try {
    const result = await withTransaction(async () => {
      // 1. Anything still actually stored here?
      const occupied = await queryOne<{ n: number }>(
        `SELECT COUNT(*)::int AS n FROM stock WHERE warehouse_id = $1 AND qty > 0`,
        [id],
      )
      if (occupied && occupied.n > 0) {
        return {
          success: false as const,
          error: "Impossible de supprimer : des produits sont encore en stock dans cet entrepÃ´t. TransfÃ©rez-les d'abord.",
        }
      }

      // 2. Purge the zero-quantity placeholder rows, then delete.
      await query(`DELETE FROM stock WHERE warehouse_id = $1 AND qty = 0`, [id])
      await query(`DELETE FROM warehouses WHERE id = $1`, [id])
      return { success: true as const }
    })

    revalidatePath("/dashboard/warehouses")
    return result
  } catch (error: any) {
    console.error("Delete warehouse error:", error)
    if (error?.code === "23503" || String(error?.message).includes("violates foreign key")) {
      // Real history (stock movements, delivery notes, invoicesâ€¦) references
      // this warehouse â€” that is business history, not deletable residue.
      return {
        success: false,
        error: "Impossible de supprimer : cet entrepÃ´t est rÃ©fÃ©rencÃ© par des mouvements de stock ou des documents. Vous pouvez le dÃ©sactiver ou le renommer, mais pas le supprimer.",
      }
    }
    return { success: false, error: "Ã‰chec de la suppression de l'entrepÃ´t." }
  }
}
