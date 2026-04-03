"use client"

import React, { createContext, useContext, useState } from "react"

interface HeaderContextType {
    title: string
    description: React.ReactNode
    setHeader: (title: string, description: React.ReactNode) => void
}

const HeaderContext = createContext<HeaderContextType | undefined>(undefined)

export function HeaderProvider({ children }: { children: React.ReactNode }) {
    const [title, setTitle] = useState("")
    const [description, setDescription] = useState<React.ReactNode>("")

    const setHeader = (t: string, d: React.ReactNode) => {
        setTitle(t)
        setDescription(d)
    }

    return (
        <HeaderContext.Provider value={{ title, description, setHeader }}>
            {children}
        </HeaderContext.Provider>
    )
}

export function useHeader() {
    const context = useContext(HeaderContext)
    if (context === undefined) {
        throw new Error("useHeader must be used within a HeaderProvider")
    }
    return context
}
