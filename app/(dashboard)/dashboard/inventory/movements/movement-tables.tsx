"use client"

import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate } from "@/lib/date-utils"
import type { MovementRow } from "./types"

interface MovementSectionProps {
    emptyLabel: string
    counterpartyLabel: string
    priceLabel: string
    hrefBase: string
    movements: MovementRow[]
}

export function MovementSection({
    emptyLabel,
    counterpartyLabel,
    priceLabel,
    hrefBase,
    movements,
}: MovementSectionProps) {
    return (
        <Card>
            <CardContent>
                {movements.length === 0 ? (
                    <p className="text-muted-foreground text-sm py-4 text-center">{emptyLabel}</p>
                ) : (
                    <>
                        {/* md+ : full table */}
                        <div className="hidden md:block">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>{counterpartyLabel}</TableHead>
                                        <TableHead>N° BL</TableHead>
                                        <TableHead className="text-right">Qté</TableHead>
                                        <TableHead className="text-right">{priceLabel}</TableHead>
                                        <TableHead className="text-right">Total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {movements.map((movement) => (
                                        <TableRow key={movement.id}>
                                            <TableCell>{formatDate(movement.date)}</TableCell>
                                            <TableCell className="font-medium">{movement.name}</TableCell>
                                            <TableCell>
                                                <Link
                                                    href={`${hrefBase}/${movement.deliveryNoteId}`}
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    #{movement.deliveryNoteNumber}
                                                </Link>
                                            </TableCell>
                                            <TableCell className="text-right font-mono text-amber-600">
                                                {Number(movement.qty).toFixed(0)}
                                            </TableCell>
                                            <TableCell className="text-right font-mono">
                                                {Number(movement.price).toFixed(2)} DH
                                            </TableCell>
                                            <TableCell className="text-right font-mono font-medium">
                                                {Number(movement.total).toFixed(2)} DH
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        {/* < md : compact card rows */}
                        <div className="md:hidden space-y-2">
                            {movements.map((movement) => (
                                <div
                                    key={movement.id}
                                    className="rounded-lg border border-border/60 p-3"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <p className="font-medium text-sm leading-snug">{movement.name}</p>
                                        <span className="font-mono text-sm text-amber-600 shrink-0">
                                            {Number(movement.qty).toFixed(0)}
                                        </span>
                                    </div>
                                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                        <span className="truncate">
                                            {formatDate(movement.date)}
                                            {" · "}
                                            <Link
                                                href={`${hrefBase}/${movement.deliveryNoteId}`}
                                                className="text-blue-600 hover:underline"
                                            >
                                                #{movement.deliveryNoteNumber}
                                            </Link>
                                        </span>
                                        <span className="font-mono font-medium text-foreground shrink-0">
                                            {Number(movement.total).toFixed(2)} DH
                                        </span>
                                    </div>
                                    <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                                        <span className="text-muted-foreground">{priceLabel}</span>
                                        <span className="font-mono text-muted-foreground shrink-0">
                                            {Number(movement.price).toFixed(2)} DH
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    )
}
