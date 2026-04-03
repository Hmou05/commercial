"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertCircle, Trash2, Edit, Calendar, Tag, MoreHorizontal } from "lucide-react"
import { deletePromotion } from "./actions"
import Link from "next/link"
import { format } from "date-fns"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"

export function PromotionsClient({ initialPromotions }: { initialPromotions: any[] }) {
  const [promotions, setPromotions] = useState(initialPromotions)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    if (!deleteId) return
    setLoading(true)
    try {
      await deletePromotion(deleteId)
      setPromotions(promotions.filter((p) => p.id !== deleteId))
    } catch (error) {
      console.error("Error deleting promotion:", error)
    } finally {
      setLoading(false)
      setDeleteId(null)
    }
  }

  if (promotions.length === 0) {
    return (
      <Card className="border-dashed border-2 bg-transparent shadow-none">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="rounded-full bg-primary/10 p-4 mb-4">
            <Tag className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No promotions yet</h3>
          <p className="text-sm text-muted-foreground max-w-sm mb-6">
            Create your first promotional campaign to attract customers and boost sales.
          </p>
          <Link href="/dashboard/promotions/new">
            <Button>Create Promotion</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {promotions.map((promotion) => (
          <Card key={promotion.id} className="group overflow-hidden transition-all hover:shadow-lg bg-card/50 backdrop-blur-sm border-muted/50">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="line-clamp-1 text-lg group-hover:text-primary transition-colors">
                    {promotion.name}
                  </CardTitle>
                  <CardDescription className="line-clamp-1">
                    {promotion.description || "No description provided"}
                  </CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Open menu</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <Link href={`/dashboard/promotions/${promotion.id}`}>
                      <DropdownMenuItem>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                    </Link>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteId(promotion.id)}>
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent className="pb-3 grid gap-4">
              <div className="flex items-center justify-between p-3 rounded-md bg-secondary/50">
                <div className="text-sm font-medium text-muted-foreground flex items-center">
                  <Tag className="h-3.5 w-3.5 mr-2" />
                  Discount
                </div>
                <div className="font-bold text-lg text-primary">
                  {promotion.discount_type === "percentage"
                    ? `${promotion.discount_value}%`
                    : `$${promotion.discount_value}`}
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span className="flex items-center">
                    <Calendar className="h-3.5 w-3.5 mr-2" />
                    Status
                  </span>
                  <Badge variant={promotion.is_active ? "default" : "secondary"}>
                    {promotion.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span className="flex items-center">
                    <Calendar className="h-3.5 w-3.5 mr-2" />
                    Valid Until
                  </span>
                  <span className="font-medium text-foreground">
                    {format(new Date(promotion.valid_until), "PP")}
                  </span>
                </div>
              </div>
            </CardContent>
            <CardFooter className="pt-3 border-t bg-muted/20">
              <div className="w-full grid grid-cols-2 gap-2">
                <Link href={`/dashboard/promotions/${promotion.id}`} className="w-full">
                  <Button variant="outline" size="sm" className="w-full h-8">
                    Edit
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full h-8 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
                  onClick={() => setDeleteId(promotion.id)}
                >
                  Delete
                </Button>
              </div>
            </CardFooter>
          </Card>
        ))}
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the promotion and remove it from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={loading}
            >
              {loading ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
