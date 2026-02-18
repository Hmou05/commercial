"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import type { Box, Product } from "@/lib/types"
import { createBox, updateBox } from "./actions"

const boxSchema = z.object({
    simple_product_id: z.string().min(1, "L'article simple est requis"),
    quantity: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
        message: "La quantité doit être un nombre supérieur à 0",
    }),
})

type BoxFormValues = z.infer<typeof boxSchema>

interface BoxFormProps {
    box?: Box | null
    products: Product[]
    onSuccess: () => void
}

export function BoxForm({ box, products, onSuccess }: BoxFormProps) {
    const [loading, setLoading] = useState(false)

    const form = useForm<BoxFormValues>({
        resolver: zodResolver(boxSchema),
        defaultValues: {
            simple_product_id: box?.simple_product_id.toString() || "",
            quantity: box?.quantity.toString() || "12",
        },
    })

    async function onSubmit(values: BoxFormValues) {
        setLoading(true)
        try {
            if (box) {
                const result = await updateBox(box.id, {
                    quantity: Number(values.quantity),
                })
                if (result.success) {
                    toast.success("Boîte mise à jour")
                    onSuccess()
                } else {
                    toast.error(result.error)
                }
            } else {
                const result = await createBox({
                    simple_product_id: Number(values.simple_product_id),
                    quantity: Number(values.quantity),
                })
                if (result.success) {
                    toast.success("Boîte créée")
                    onSuccess()
                } else {
                    toast.error(result.error)
                }
            }
        } catch (error) {
            toast.error("Une erreur est survenue")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                    control={form.control}
                    name="simple_product_id"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Article Simple</FormLabel>
                            <Select
                                disabled={!!box || loading}
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                            >
                                <FormControl>
                                    <SelectTrigger className="h-12 rounded-2xl border-none bg-muted/50">
                                        <SelectValue placeholder="Choisir un article" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent className="rounded-2xl border-none shadow-2xl">
                                    {products.map((p) => (
                                        <SelectItem key={p.id} value={p.id.toString()} className="rounded-xl">
                                            {p.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Quantité par Boîte</FormLabel>
                            <FormControl>
                                <Input
                                    {...field}
                                    type="number"
                                    disabled={loading}
                                    className="h-12 rounded-2xl border-none bg-muted/50"
                                    placeholder="Ex: 12"
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="flex justify-end gap-3 pt-4">
                    <Button
                        type="submit"
                        disabled={loading}
                        className="h-12 px-8 rounded-2xl font-bold uppercase tracking-widest shadow-lg shadow-primary/25"
                    >
                        {loading ? "Enregistrement..." : box ? "Modifier" : "Créer"}
                    </Button>
                </div>
            </form>
        </Form>
    )
}
