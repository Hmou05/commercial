"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function SystemSettingsPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)
  const [alertContent, setAlertContent] = useState({ title: "", description: "" })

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
    defaultCurrency: "MAD",
    fiscalYear: "",
    invoicePrefix: "INV",
    quotePrefix: "QT",
  })

  useEffect(() => {
    loadSettings()
  }, [])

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
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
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
        <div>
          <h1 className="text-2xl font-bold">System Settings</h1>
          <p className="text-muted-foreground">Configure your company and system information</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Company Information</CardTitle>
          <CardDescription>Basic company details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sub-title">Activity Subtitle</Label>
                <Input
                  id="sub-title"
                  placeholder="Vente et Installation..."
                  value={companyInfo.sub_title}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, sub_title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="logo-url">Logo URL</Label>
                <Input
                  id="logo-url"
                  placeholder="https://..."
                  value={companyInfo.logo_url}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, logo_url: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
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

            <div className="grid grid-cols-2 gap-4">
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

            <div className="grid grid-cols-2 gap-4">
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

            <Button onClick={handleSaveCompanyInfo} disabled={isSaving}>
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
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="default-currency">Default Currency</Label>
                <Input
                  id="default-currency"
                  placeholder="MAD"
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

            <div className="grid grid-cols-2 gap-4">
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

            <Button onClick={handleSaveBusinessSettings} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Business Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3 pt-4">
        <Button variant="outline" asChild>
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
