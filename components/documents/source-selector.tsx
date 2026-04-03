"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Plus, Check, Search } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

interface SourceDocument {
    id: number
    number: string
    date: string
    customer_name: string
    total_ttc: number
}

interface DocumentSourceSelectorProps {
    type: "delivery-note" | "invoice"
    sourceDocuments: SourceDocument[]
    onSelectManual: () => void
    onSelectSources: (ids: string[]) => void
}

export function DocumentSourceSelector({
    type,
    sourceDocuments,
    onSelectManual,
    onSelectSources,
}: DocumentSourceSelectorProps) {
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [search, setSearch] = useState("")

    const filteredDocs = sourceDocuments.filter(
        (doc) =>
            (doc.number?.toString() || "").toLowerCase().includes(search.toLowerCase()) ||
            (doc.customer_name?.toString() || "").toLowerCase().includes(search.toLowerCase())
    )

    const sourceName = type === "delivery-note" ? "Quote" : "Delivery Note"

    return (
        <div className="grid gap-6 md:grid-cols-2">
            <Card
                className="cursor-pointer hover:border-primary transition-colors border-2"
                onClick={onSelectManual}
            >
                <CardHeader>
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                        <Plus className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle>Manual Entry</CardTitle>
                    <CardDescription>
                        Create a new document from scratch by manually adding items.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button variant="outline" className="w-full">
                        Start Manual Entry
                    </Button>
                </CardContent>
            </Card>

            <Card className="flex flex-col border-2">
                <CardHeader>
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                        <FileText className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle>Import from {sourceName}s</CardTitle>
                    <CardDescription>
                        Select one or more existing {sourceName}s to import items from.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 space-y-4">
                    <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                            placeholder={`Search ${sourceName}s...`}
                            className="w-full pl-8 pr-4 py-2 text-sm border rounded-md"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <ScrollArea className="h-[200px] border rounded-md p-2">
                        {filteredDocs.length > 0 ? (
                            <div className="space-y-2">
                                {filteredDocs.map((doc) => (
                                    <div
                                        key={doc.id}
                                        className={cn(
                                            "flex items-center space-x-3 p-2 rounded-md hover:bg-muted cursor-pointer transition-colors",
                                            selectedIds.includes(doc.id) && "bg-muted"
                                        )}
                                        onClick={() => {
                                            if (selectedIds.includes(doc.id)) {
                                                setSelectedIds(selectedIds.filter((id) => id !== doc.id))
                                            } else {
                                                setSelectedIds([...selectedIds, doc.id])
                                            }
                                        }}
                                    >
                                        <Checkbox
                                            checked={selectedIds.includes(doc.id)}
                                            onCheckedChange={() => { }} // Handled by div click
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate">{doc.number}</p>
                                            <p className="text-xs text-muted-foreground truncate">
                                                {doc.customer_name} • {new Date(doc.date).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <div className="text-sm font-semibold">
                                            {doc.total_ttc.toFixed(2)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                                No {sourceName.toLowerCase()}s found.
                            </div>
                        )}
                    </ScrollArea>

                    <Button
                        className="w-full"
                        disabled={selectedIds.length === 0}
                        onClick={() => onSelectSources(selectedIds)}
                    >
                        Import {selectedIds.length} {sourceName}{selectedIds.length > 1 ? "s" : ""}
                    </Button>
                </CardContent>
            </Card>
        </div>
    )
}
