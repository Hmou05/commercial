"use client"

import { useEffect } from "react"
import { useHeader } from "@/app/providers/header-context"

export default function PageHeader({ title, description }: { title: string, description: React.ReactNode }) {
    const { setHeader } = useHeader()

    useEffect(() => {
        setHeader(title, description)
        // Cleanup on unmount - Optional, but keeps navbar clean
        return () => setHeader("", "")
    }, [title, description, setHeader])

    return null
}