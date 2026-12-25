"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

interface Entity {
    /** Database id (uuid string). */
    id: string
    name: string
    [key: string]: any
}

interface EntitySearchProps {
    entities: Entity[]
    onSelect: (entityId: any) => void
    value?: string
    placeholder?: string
    emptyMessage?: string
    disabled?: boolean
}

export function EntitySearch({
    entities,
    onSelect,
    value,
    placeholder = "Sélectionner...",
    emptyMessage = "Aucun résultat trouvé.",
    disabled
}: EntitySearchProps) {
    const [open, setOpen] = React.useState(false)
    const [searchQuery, setSearchQuery] = React.useState("")

    const selectedEntity = entities.find((e) => e.id === value)

    const filteredEntities = React.useMemo(() => {
        if (!searchQuery) return entities
        return entities.filter((entity) =>
            entity.name.toLowerCase().includes(searchQuery.toLowerCase())
        )
    }, [entities, searchQuery])

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between font-normal bg-background"
                    disabled={disabled}
                >
                    <span className="truncate">
                        {selectedEntity ? selectedEntity.name : placeholder}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                <Command>
                    <CommandInput
                        placeholder="Rechercher..."
                        value={searchQuery}
                        onValueChange={setSearchQuery}
                    />
                    <CommandList>
                        <CommandEmpty>{emptyMessage}</CommandEmpty>
                        <CommandGroup>
                            {filteredEntities.map((entity) => (
                                <CommandItem
                                    key={entity.id}
                                    value={entity.name}
                                    onSelect={() => {
                                        onSelect(entity.id)
                                        setOpen(false)
                                        setSearchQuery("")
                                    }}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === entity.id ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    <span className="truncate">{entity.name}</span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
