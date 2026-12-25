"use client"

import React, { createContext, useContext, useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'

export type ModuleType = 'data' | 'projects' | 'sales' | 'purchase' | 'settings' | 'tools'

interface ModuleContextType {
    currentModule: ModuleType
    setModule: (module: ModuleType) => void
}

const ModuleContext = createContext<ModuleContextType | undefined>(undefined)

// Route groups that belong to the "data" (master data) module. Any /dashboard
// path outside the three explicit modules and this group falls back to data,
// so no path can leave a stale module's sidebar in place.
const DATA_MODULE_PREFIXES = [
    '/dashboard/customers',
    '/dashboard/suppliers',
    '/dashboard/products',
    '/dashboard/inventory',
    '/dashboard/warehouses',
    '/dashboard/workers',
]

const SETTINGS_MODULE_PREFIXES = [
    '/dashboard/settings',
    '/dashboard/finance',
    '/dashboard/reports',
    '/dashboard/analytics',
    '/dashboard/budgets',
    '/dashboard/tasks',
    '/dashboard/import-export',
]

function moduleForPath(pathname: string): ModuleType | null {
    if (pathname.startsWith('/dashboard/projects')) return 'projects'
    if (pathname.startsWith('/dashboard/tools')) return 'tools'
    if (pathname.startsWith('/dashboard/sales')) return 'sales'
    if (pathname.startsWith('/dashboard/purchase')) return 'purchase'
    if (SETTINGS_MODULE_PREFIXES.some((p) => pathname.startsWith(p))) return 'settings'
    if (pathname === '/dashboard' || DATA_MODULE_PREFIXES.some((p) => pathname.startsWith(p))) return 'data'
    return null
}

export function ModuleProvider({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const [currentModule, setCurrentModule] = useState<ModuleType>('data')

    useEffect(() => {
        const saved = localStorage.getItem('activeModule') as ModuleType
        if (saved && ['data', 'projects', 'sales', 'purchase', 'settings', 'tools'].includes(saved)) {
            setCurrentModule(saved)
        }
    }, [])

    useEffect(() => {
        const resolvedModule = moduleForPath(pathname)
        if (resolvedModule) {
            setCurrentModule(resolvedModule)
        }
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
