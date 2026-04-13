"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"

interface PerformanceSettings {
    dataRefreshInterval: number
    enableCaching: boolean
    cacheTimeout: number
    enableLazyLoading: boolean
    paginationSize: number
    enableCompression: boolean
    enableIndexing: boolean
}

interface CompanySettings {
    companyName: string
    sub_title: string
    logo_url: string
    email: string
    phone: string
    taxId: string
    rc: string
    address: string
    city: string
    country: string
}

interface BusinessSettings {
    defaultCurrency: string
    fiscalYear: string
    invoicePrefix: string
    quotePrefix: string
}

interface Settings {
    performance: PerformanceSettings
    company: CompanySettings
    business: BusinessSettings
}

interface SettingsContextType {
    settings: Settings
    isLoading: boolean
    refreshSettings: () => Promise<void>
    refreshCounter: number
}

const defaultPerformance: PerformanceSettings = {
    dataRefreshInterval: 30, // seconds
    enableCaching: true,
    cacheTimeout: 60,
    enableLazyLoading: true,
    paginationSize: 20,
    enableCompression: true,
    enableIndexing: true,
}

const defaultCompany: CompanySettings = {
    companyName: "",
    sub_title: "",
    logo_url: "",
    email: "",
    phone: "",
    taxId: "",
    rc: "",
    address: "",
    city: "",
    country: "",
}

const defaultBusiness: BusinessSettings = {
    defaultCurrency: "MAD",
    fiscalYear: "",
    invoicePrefix: "INV",
    quotePrefix: "QT",
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined)

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const [settings, setSettings] = useState<Settings>({
        performance: defaultPerformance,
        company: defaultCompany,
        business: defaultBusiness,
    })
    const [isLoading, setIsLoading] = useState(true)
    const [refreshCounter, setRefreshCounter] = useState(0)

    const fetchCategory = useCallback(async (category: string, defaultValue: any) => {
        try {
            const res = await fetch(`/api/settings?category=${category}`)
            if (res.ok) {
                const json = await res.json()
                return json.data || defaultValue
            }
        } catch (e) {
            console.error(`Error fetching ${category} settings:`, e)
        }
        return defaultValue
    }, [])

    const refreshSettings = useCallback(async () => {
        const [perf, comp, biz] = await Promise.all([
            fetchCategory("performance", defaultPerformance),
            fetchCategory("company", defaultCompany),
            fetchCategory("business", defaultBusiness),
        ])

        setSettings({
            performance: { ...defaultPerformance, ...perf },
            company: { ...defaultCompany, ...comp },
            business: { ...defaultBusiness, ...biz },
        })
        setIsLoading(false)
    }, [fetchCategory])

    useEffect(() => {
        refreshSettings()
    }, [refreshSettings])

    // Auto-refresh logic
    useEffect(() => {
        const interval = settings.performance.dataRefreshInterval
        if (typeof interval !== 'number' || interval <= 0) return

        const timer = setInterval(() => {
            setRefreshCounter(prev => prev + 1)
            console.log("Auto-refresh triggered")
        }, interval * 1000)

        return () => clearInterval(timer)
    }, [settings.performance.dataRefreshInterval])

    return (
        <SettingsContext.Provider value={{ settings, isLoading, refreshSettings, refreshCounter }}>
            {children}
        </SettingsContext.Provider>
    )
}

export function useSettings() {
    const context = useContext(SettingsContext)
    if (context === undefined) {
        throw new Error("useSettings must be used within a SettingsProvider")
    }
    return context
}

export function useAutoRefresh() {
    const { refreshCounter } = useSettings()
    const router = useRouter()

    useEffect(() => {
        if (refreshCounter > 0) {
            router.refresh()
        }
    }, [refreshCounter, router])
}
