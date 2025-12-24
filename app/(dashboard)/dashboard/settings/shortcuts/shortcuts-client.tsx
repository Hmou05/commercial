"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Keyboard } from "lucide-react"

interface Shortcut {
  action: string
  description: string
  keys: string[]
  category: string
}

const defaultShortcuts: Shortcut[] = [
  {
    action: "Open Command Palette",
    description: "Quick access to all commands and navigation",
    keys: ["Ctrl", "K"],
    category: "Global",
  },
  {
    action: "Toggle Theme",
    description: "Switch between light and dark mode",
    keys: ["Ctrl", "Shift", "T"],
    category: "Global",
  },
  {
    action: "New Invoice",
    description: "Create a new customer invoice",
    keys: ["Alt", "I"],
    category: "Sales",
  },
  {
    action: "New Quote",
    description: "Create a new customer quote",
    keys: ["Alt", "Q"],
    category: "Sales",
  },
  {
    action: "New Purchase Order",
    description: "Create a new purchase order",
    keys: ["Alt", "P"],
    category: "Purchasing",
  },
  {
    action: "New Product",
    description: "Add a new product to inventory",
    keys: ["Alt", "N"],
    category: "Inventory",
  },
  {
    action: "New Customer",
    description: "Add a new customer",
    keys: ["Alt", "C"],
    category: "Contacts",
  },
  {
    action: "New Supplier",
    description: "Add a new supplier",
    keys: ["Alt", "S"],
    category: "Contacts",
  },
  {
    action: "Go to Dashboard",
    description: "Navigate to main dashboard",
    keys: ["G", "D"],
    category: "Navigation",
  },
  {
    action: "View Notifications",
    description: "Open notifications panel",
    keys: ["Ctrl", "Shift", "N"],
    category: "Global",
  },
]

export function ShortcutsClient() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("All")

  const categories = ["All", ...Array.from(new Set(defaultShortcuts.map((s) => s.category)))]

  const filteredShortcuts = defaultShortcuts.filter((shortcut) => {
    const matchesSearch =
      shortcut.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shortcut.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "All" || shortcut.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search shortcuts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </Button>
            ))}
          </div>
        </div>

        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Shortcut</TableHead>
                <TableHead>Category</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredShortcuts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground h-32">
                    <div className="flex flex-col items-center gap-2">
                      <Keyboard className="h-8 w-8 opacity-50" />
                      <p>No shortcuts found</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredShortcuts.map((shortcut, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{shortcut.action}</TableCell>
                    <TableCell className="text-muted-foreground">{shortcut.description}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {shortcut.keys.map((key, i) => (
                          <kbd
                            key={i}
                            className="inline-flex h-6 items-center gap-1 rounded border bg-muted px-2 font-mono text-xs font-medium text-muted-foreground"
                          >
                            {key}
                          </kbd>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{shortcut.category}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="p-6 bg-muted/50">
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          <Keyboard className="h-4 w-4" />
          Pro Tips
        </h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>• Keyboard shortcuts work on any page except when typing in input fields</li>
          <li>
            • Press <kbd className="px-1 border rounded bg-background">Ctrl+K</kbd> to open the command palette for
            quick navigation
          </li>
          <li>
            • Sequence shortcuts like <kbd className="px-1 border rounded bg-background">G</kbd> then{" "}
            <kbd className="px-1 border rounded bg-background">D</kbd> must be pressed within 1 second
          </li>
          <li>
            • Use <kbd className="px-1 border rounded bg-background">Esc</kbd> to close dialogs and modals
          </li>
        </ul>
      </Card>
    </div>
  )
}
