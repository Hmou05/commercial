"use client"

import React, { createContext, useContext, useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'

export type ModuleType = 'data' | 'sales' | 'purchase' | 'settings'

interface ModuleContextType {
    currentModule: ModuleType
    setModule: (module: ModuleType) => void
}

const ModuleContext = createContext<ModuleContextType | undefined>(undefined)

export function ModuleProvider({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const [currentModule, setCurrentModule] = useState<ModuleType>('data')

    useEffect(() => {
        const saved = localStorage.getItem('activeModule') as ModuleType
        if (saved && ['data', 'sales', 'purchase', 'settings'].includes(saved)) {
            setCurrentModule(saved)
        }
    }, [])

    useEffect(() => {
        if (pathname.startsWith('/dashboard/sales')) setCurrentModule('sales')
        else if (pathname.startsWith('/dashboard/purchase')) setCurrentModule('purchase')
        else if (pathname.startsWith('/dashboard/settings')) setCurrentModule('settings')
        else if (pathname.startsWith('/dashboard/products') || pathname.startsWith('/dashboard/customers') || pathname.startsWith('/dashboard/suppliers')) setCurrentModule('data')
    }, [pathname])

    const setModule = (module: ModuleType) => {
        setCurrentModule(module)
        localStorage.setItem('activeModule', module)
    }

    return (
        <ModuleContext.Provider value={{ currentModule, setModule }}>
            {children}
        </ModuleContext.Provider>
    )
}

export function useModule() {
    const context = useContext(ModuleContext)
    if (context === undefined) {
        throw new Error('useModule must be used within a ModuleProvider')
    }
    return context
}
