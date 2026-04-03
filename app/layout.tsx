import type React from "react"
import type { Metadata, Viewport } from "next"

import { Toaster } from "@/components/ui/sonner"
// @ts-ignore
import "./globals.css"

import { Inter, Geist_Mono as V0_Font_Geist_Mono, Source_Serif_4 as V0_Font_Source_Serif_4 } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"

const _inter = Inter({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"] })
const _geistMono = V0_Font_Geist_Mono({
    subsets: ["latin"],
    weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
})
const _sourceSerif_4 = V0_Font_Source_Serif_4({
    subsets: ["latin"],
    weight: ["200", "300", "400", "500", "600", "700", "800", "900"],
})

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
    title: "Commercial Management System",
    description: "Complete ERP solution for commercial management including inventory, sales, and purchasing",
    generator: 'v0.app'
}

export const viewport: Viewport = {
    themeColor: "#3b82f6",
}

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <html lang="en" data-theme="light"
            style={{ colorScheme: "light" }} suppressHydrationWarning data-lt-installed="true">
            <body className={`${inter.className} antialiased`}>
                <ThemeProvider>
                    {children}
                    <Toaster />
                </ThemeProvider>
            </body>
        </html >
    )
}
