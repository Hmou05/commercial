"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"

import { useSettings } from "@/app/providers/settings-context"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import PageHeader from "@/components/layout/PageHeader"

export default function SystemSettingsPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)
  const [alertContent, setAlertContent] = useState({ title: "", description: "" })
  const { refreshSettings } = useSettings()

  const [companyInfo, setCompanyInfo] = useState({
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
  })

  const [businessSettings, setBusinessSettings] = useState({
    defaultCurrency: "DH",
    fiscalYear: "",
    invoicePrefix: "INV",
    quotePrefix: "QT",
  })

  useEffect(() => {
    loadSettings()
  }, [])

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showAlert("Error", "Please select a valid image file (PNG, JPG, SVG)")
      return
    }

    // Validate size (limit to 2MB for Base64 storage)
    if (file.size > 2 * 1024 * 1024) {
      showAlert("Error", "Image size should be less than 2MB")
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      setCompanyInfo({ ...companyInfo, logo_url: event.target?.result as string })
    }
    reader.readAsDataURL(file)
  }

  async function loadSettings() {
    try {
      const [companyRes, businessRes] = await Promise.all([
        fetch("/api/settings?category=company"),
        fetch("/api/settings?category=business"),
      ])

      if (companyRes.ok) {
        const data = await companyRes.json()
        if (data.data) setCompanyInfo(data.data)
      }

      if (businessRes.ok) {
        const data = await businessRes.json()
        if (data.data) setBusinessSettings(data.data)
      }
    } catch (error) {
      console.error("Error loading settings:", error)
    } finally {
      setIsLoading(false)
    }
  }

  function showAlert(title: string, description: string) {
    setAlertContent({ title, description })
    setAlertOpen(true)
  }

  async function handleSaveCompanyInfo() {
    setIsSaving(true)
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: "company", settings: companyInfo }),
      })

      if (response.ok) {
        showAlert("Success", "Company information saved successfully")
        await refreshSettings()
      } else {
        showAlert("Error", "Failed to save company information")
      }
    } catch (error) {
      console.error("Error saving settings:", error)
      showAlert("Error", "Failed to save settings")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveBusinessSettings() {
    setIsSaving(true)
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: "business", settings: businessSettings }),
      })

      if (response.ok) {
        showAlert("Success", "Business settings saved successfully")
        await refreshSettings()
      } else {
        showAlert("Error", "Failed to save business settings")
      }
    } catch (error) {
      console.error("Error saving settings:", error)
      showAlert("Error", "Failed to save settings")
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/settings">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <PageHeader title="System Settings" description="Configure your company and system information" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Company Information</CardTitle>
          <CardDescription>Basic company details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="company-name">Company Name</Label>
                <Input
                  id="company-name"
                  placeholder="Your company name"
                  value={companyInfo.companyName}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, companyName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-email">Email</Label>
                <Input
                  id="company-email"
                  type="email"
                  placeholder="contact@company.com"
                  value={companyInfo.email}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, email: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sub-title">Activity Subtitle</Label>
                <Input
                  id="sub-title"
                  placeholder="Vente et Installation..."
                  value={companyInfo.sub_title}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, sub_title: e.target.value })}
                />
              </div>
              <div className="space-y-4">
                <Label htmlFor="logo-upload">Logo de l'entreprise</Label>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                  {companyInfo.logo_url ? (
                    <div className="relative group h-24 w-24 border-2 border-emerald-100 rounded-xl bg-white flex items-center justify-center overflow-hidden shadow-sm">
                      <img
                        src={companyInfo.logo_url}
                        alt="Logo Preview"
                        className="max-h-full max-w-full object-contain p-2"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=No+Logo';
                        }}
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-7 text-[10px]"
                          onClick={() => setCompanyInfo({ ...companyInfo, logo_url: '' })}
                        >
                          Retirer
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="h-24 w-24 border-2 border-dashed border-border rounded-lg bg-muted flex items-center justify-center text-[10px] text-muted-foreground text-center px-4 font-medium uppercase tracking-wider leading-relaxed">
                      Aucun Logo
                    </div>
                  )}

                  <div className="flex-1 space-y-3">
                    <div className="flex flex-col gap-2">
                      <Input
                        id="logo-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleLogoUpload}
                      />
                      <Button
                        variant="outline"
                        className="w-full border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 transition-all font-bold"
                        onClick={() => document.getElementById('logo-upload')?.click()}
                      >
                        {companyInfo.logo_url ? "Remplacer le Logo" : "Choisir un Fichier"}
                      </Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground italic px-1">
                      Sélectionnez une image (PNG, JPG, SVG). Taille max: 2Mo.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  placeholder="+212 5XX XXX XXX"
                  value={companyInfo.phone}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tax-id">ICE (Tax ID)</Label>
                <Input
                  id="tax-id"
                  placeholder="ICE number"
                  value={companyInfo.taxId}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, taxId: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="rc">RC (Registre Commerce)</Label>
                <Input
                  id="rc"
                  placeholder="RC number"
                  value={companyInfo.rc}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, rc: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                placeholder="Company address"
                rows={3}
                value={companyInfo.address}
                onChange={(e) => setCompanyInfo({ ...companyInfo, address: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  placeholder="City"
                  value={companyInfo.city}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, city: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Input
                  id="country"
                  placeholder="Country"
                  value={companyInfo.country}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, country: e.target.value })}
                />
              </div>
            </div>

            <Button onClick={handleSaveCompanyInfo} disabled={isSaving} className="w-full sm:w-auto">
              {isSaving ? "Saving..." : "Save Company Info"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Business Settings</CardTitle>
          <CardDescription>Configure business rules and defaults</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="default-currency">Default Currency</Label>
                <Input
                  id="default-currency"
                  placeholder="DH"
                  value={businessSettings.defaultCurrency}
                  onChange={(e) => setBusinessSettings({ ...businessSettings, defaultCurrency: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fiscal-year">Fiscal Year Start</Label>
                <Input
                  id="fiscal-year"
                  type="date"
                  value={businessSettings.fiscalYear}
                  onChange={(e) => setBusinessSettings({ ...businessSettings, fiscalYear: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="invoice-prefix">Invoice Number Prefix</Label>
                <Input
                  id="invoice-prefix"
                  placeholder="INV"
                  value={businessSettings.invoicePrefix}
                  onChange={(e) => setBusinessSettings({ ...businessSettings, invoicePrefix: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-prefix">Quote Number Prefix</Label>
                <Input
                  id="quote-prefix"
                  placeholder="QT"
                  value={businessSettings.quotePrefix}
                  onChange={(e) => setBusinessSettings({ ...businessSettings, quotePrefix: e.target.value })}
                />
              </div>
            </div>

            <Button onClick={handleSaveBusinessSettings} disabled={isSaving} className="w-full sm:w-auto">
              {isSaving ? "Saving..." : "Save Business Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3 pt-4">
        <Button variant="outline" asChild className="w-full sm:w-auto">
          <Link href="/dashboard/settings">Back to Settings</Link>
        </Button>
      </div>

      <AlertDialog open={alertOpen} onOpenChange={setAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{alertContent.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {alertContent.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setAlertOpen(false)}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
