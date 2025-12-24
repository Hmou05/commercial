"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertCircle, Trash2, Edit } from "lucide-react"
import { deletePromotion } from "./actions"
import Link from "next/link"

export function PromotionsClient({ initialPromotions }: { initialPromotions: any[] }) {
  const [promotions, setPromotions] = useState(initialPromotions)
  const [loading, setLoading] = useState(false)

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure?")) return
    setLoading(true)
    try {
      await deletePromotion(id)
      setPromotions(promotions.filter((p) => p.id !== id))
    } catch (error) {
      console.error("Error deleting promotion:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid gap-4">
      {promotions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-semibold">No promotions found</p>
            <p className="text-sm text-muted-foreground">Create your first promotion to get started</p>
          </CardContent>
        </Card>
      ) : (
        promotions.map((promotion) => (
          <Card key={promotion.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle>{promotion.name}</CardTitle>
                  <CardDescription>{promotion.description}</CardDescription>
                </div>
                <Badge variant={promotion.is_active ? "default" : "secondary"}>
                  {promotion.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Discount</p>
                  <p className="font-semibold">
                    {promotion.discount_type === "percentage"
                      ? `${promotion.discount_value}%`
                      : `$${promotion.discount_value}`}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Valid Until</p>
                  <p className="font-semibold">{new Date(promotion.valid_until).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/dashboard/promotions/${promotion.id}`} className="flex-1">
                  <Button variant="outline" className="w-full bg-transparent">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </Link>
                <Button variant="destructive" onClick={() => handleDelete(promotion.id)} disabled={loading}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
