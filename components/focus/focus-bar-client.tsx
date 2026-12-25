"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { Building2, Check, Target, Users, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { listFocusableParties, setFocus } from "@/app/(dashboard)/dashboard/focus/actions"
import type { FocusState, FocusableParty, FocusKind } from "@/lib/focus"

interface FocusBarClientProps {
  focus: FocusState | null
  focusLabel: string | null
}

export function FocusBarClient({ focus, focusLabel }: FocusBarClientProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [busy, setBusy] = useState(false)
  const [parties, setParties] = useState<FocusableParty[] | null>(null)

  // The party list (customers + suppliers) loads once, on first open — the
  // bar itself renders on every dashboard page and must not carry the lists.
  const loadParties = useCallback(async () => {
    if (parties) return
    const result = await listFocusableParties()
    if (result.success && result.parties) {
      setParties(result.parties)
    } else {
      toast.error(result.error || "Impossible de charger les partenaires.")
    }
  }, [parties])

  useEffect(() => {
    if (open) {
      loadParties()
    }
  }, [open, loadParties])

  async function choose(kind: FocusKind, id: string) {
    setBusy(true)
    try {
      const result = await setFocus(kind, id)
      if (result.success) {
        setOpen(false)
        setSearchQuery("")
        router.refresh()
      } else {
        toast.error(result.error || "Impossible de définir le focus.")
      }
    } finally {
      setBusy(false)
    }
  }

  async function clearFocus() {
    setBusy(true)
    try {
      const result = await setFocus(null, null)
      if (!result.success) {
        toast.error(result.error || "Impossible de vider le focus.")
        return
      }
      setOpen(false)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  const normalizedQuery = searchQuery.toLowerCase()
  const filtered = (parties ?? []).filter(
    (p) => !normalizedQuery || p.name.toLowerCase().includes(normalizedQuery),
  )
  const customers = filtered.filter((p) => p.kind === "customer")
  const suppliers = filtered.filter((p) => p.kind === "supplier")

  const kindIcon = (kind: FocusKind) =>
    kind === "customer" ? (
      <Users className="h-3.5 w-3.5 shrink-0 text-primary" />
    ) : (
      <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
    )

  return (
    <div className="flex h-9 items-center gap-3 border-b border-border bg-background px-3 text-sm">
      <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Target className="h-3.5 w-3.5" />
        Mode focus
      </span>

      {focus && focusLabel ? (
        <div className="flex items-center gap-1">
          <span className="inline-flex max-w-64 items-center gap-1.5 truncate rounded-md bg-primary/10 px-2 py-0.5 font-medium text-primary">
            {kindIcon(focus.kind)}
            <span className="truncate">{focusLabel}</span>
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            title="Vider le focus"
            disabled={busy}
            onClick={clearFocus}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">
          Aucun — les formulaires demanderont le partenaire à chaque document
        </span>
      )}

      <div className="ml-auto flex items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              disabled={busy}
            >
              {focus ? "Changer de focus" : "Choisir un partenaire"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0" align="end">
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Rechercher un client ou un fournisseur…"
                value={searchQuery}
                onValueChange={setSearchQuery}
              />
              <CommandList>
                <CommandEmpty>{parties === null ? "Chargement…" : "Aucun résultat."}</CommandEmpty>
                {customers.length > 0 && (
                  <CommandGroup heading="Clients">
                    {customers.map((party) => (
                      <CommandItem
                        key={party.id}
                        value={party.name}
                        disabled={busy}
                        onSelect={() => choose(party.kind, party.id)}
                      >
                        <Users className="mr-2 h-4 w-4" />
                        <span className="truncate">{party.name}</span>
                        <Check
                          className={cn(
                            "ml-auto h-4 w-4",
                            focus?.id === party.id ? "opacity-100" : "opacity-0",
                          )}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {suppliers.length > 0 && (
                  <CommandGroup heading="Fournisseurs">
                    {suppliers.map((party) => (
                      <CommandItem
                        key={party.id}
                        value={party.name}
                        disabled={busy}
                        onSelect={() => choose(party.kind, party.id)}
                      >
                        <Building2 className="mr-2 h-4 w-4" />
                        <span className="truncate">{party.name}</span>
                        <Check
                          className={cn(
                            "ml-auto h-4 w-4",
                            focus?.id === party.id ? "opacity-100" : "opacity-0",
                          )}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}
