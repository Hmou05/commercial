import { query, queryOne } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { PromotionForm } from "../promotion-form"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

async function getPromotion(id: number) {
    try {
        const promotion = await queryOne(`SELECT * FROM Promotion WHERE id = $1`, [id])
        if (!promotion) return null

        const productRows = await query(`SELECT product_id FROM PromotionProduct WHERE promotion_id = $1`, [id])

        return {
            ...promotion,
            products: productRows.map((row: any) => row.product_id),
        }
    } catch (error) {
        console.error("Error fetching promotion:", error)
        return null
    }
}

async function getProducts() {
    try {
        const products = await query(`SELECT id, name FROM Product WHERE is_active = true ORDER BY name ASC`)
        return products
    } catch (error) {
        console.error("Error fetching products:", error)
        return []
    }
}

export default async function EditPromotionPage({ params }: { params: Promise<{ id: number }> }) {
    const session = await getSession()
    if (!session) return null

    const { id } = await params
    const numericId = Number(id)

    if (isNaN(numericId)) {
        return (
            <div className="flex flex-col items-center justify-center p-8">
                <h1 className="text-2xl font-bold mb-4">Invalid Promotion ID</h1>
                <Link href="/dashboard/promotions">
                    <Button>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Promotions
                    </Button>
                </Link>
            </div>
        )
    }

    const [promotion, products] = await Promise.all([getPromotion(numericId.toString()), getProducts()])

    if (!promotion) {
        return (
            <div className="flex flex-col items-center justify-center p-8">
                <h1 className="text-2xl font-bold mb-4">Promotion not found</h1>
                <Link href="/dashboard/promotions">
                    <Button>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Promotions
                    </Button>
                </Link>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-4">
                <Link href="/dashboard/promotions">
                    <Button variant="ghost" size="icon">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Edit Promotion</h1>
                    <p className="text-muted-foreground">Update promotion details</p>
                </div>
            </div>

            <PromotionForm products={products} promotion={promotion} />
        </div>
    )
}
