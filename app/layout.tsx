import type React from "react"
import type { Metadata, Viewport } from "next"

import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

import { Inter, Geist_Mono, Roboto, Source_Serif_4 } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"

// Inter: the closest loaded face to the system stack Lightning uses.
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter" })
// Geist Mono: document numbers and numeric columns.
const geistMono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-geist-mono" })
// Source Serif 4: printed document bodies in the Serif template theme.
const sourceSerif = Source_Serif_4({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-source-serif" })
// Roboto: default printed document face (template theme "sans").
const roboto = Roboto({
    subsets: ["latin"],
    weight: ["400", "500", "700", "900"],
    style: ["normal", "italic"],
    variable: "--font-roboto",
})

export const metadata: Metadata = {
    title: "Commercial Management System",
    description: "Solution complète de gestion commerciale : inventaire, ventes et achats",
}

export const viewport: Viewport = {
    themeColor: "#0176d3",
}

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <html lang="fr" suppressHydrationWarning>
            <body className={`${inter.variable} ${geistMono.variable} ${sourceSerif.variable} ${roboto.variable} ${inter.className} font-sans antialiased`}>
                <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                    {children}
                    <Toaster />
                </ThemeProvider>
            </body>
        </html>
    )
}
