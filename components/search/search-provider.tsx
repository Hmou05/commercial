"use client"

import React from "react"

import type { ReactNode } from "react"
import { createContext, useState, useCallback } from "react"

interface SearchContextType {
  query: string
  setQuery: (query: string) => void
  filters: Record<string, any>
  setFilters: (filters: Record<string, any>) => void
  clearSearch: () => void
}

export const SearchContext = createContext<SearchContextType | undefined>(undefined)

export function SearchProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<Record<string, any>>({})

  const clearSearch = useCallback(() => {
    setQuery("")
    setFilters({})
  }, [])

  return (
    <SearchContext.Provider value={{ query, setQuery, filters, setFilters, clearSearch }}>
      {children}
    </SearchContext.Provider>
  )
}

export function useSearch() {
  const context = React.useContext(SearchContext)
  if (context === undefined) {
    throw new Error("useSearch must be used within SearchProvider")
  }
  return context
}
