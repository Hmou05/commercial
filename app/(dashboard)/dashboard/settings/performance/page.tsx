"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeft, Zap, Database, RefreshCw, Trash2, Loader2 } from "lucide-react"
import Link from "next/link"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"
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

export default function PerformanceSettingsPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)
  const [alertContent, setAlertContent] = useState({ title: "", description: "" })
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)
  const { refreshSettings } = useSettings()

  const [performanceSettings, setPerformanceSettings] = useState({
    dataRefreshInterval: 30,
    enableCaching: true,
    cacheTimeout: 60,
    enableLazyLoading: true,
    paginationSize: 20,
    enableCompression: true,
    enableIndexing: true,
  })

  useEffect(() => {
    loadSettings()
  }, [])

  async function loadSettings() {
    try {
      const response = await fetch("/api/settings?category=performance")
      if (response.ok) {
        const data = await response.json()
        if (data.data) setPerformanceSettings(data.data)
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

  async function handleSaveSettings() {
    setIsSaving(true)
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: "performance", settings: performanceSettings }),
      })

      if (response.ok) {
        showAlert("Success", "Performance settings saved successfully")
        await refreshSettings()
      } else {
        showAlert("Error", "Failed to save performance settings")
      }
    } catch (error) {
      console.error("Error saving settings:", error)
      showAlert("Error", "Failed to save settings")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleClearCache() {
    setIsClearing(true)
    // Simulated cache clear
    setTimeout(() => {
      showAlert("Success", "Cache cleared successfully")
      setIsClearing(false)
    }, 500)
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
        <PageHeader title="Performance Settings" description="Optimize application performance and data loading" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Data Refresh
          </CardTitle>
          <CardDescription>Control how frequently data is refreshed from the server</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="refresh-interval">Auto-refresh Interval (seconds)</Label>
            <Input
              id="refresh-interval"
              type="number"
              min="10"
              max="300"
              value={performanceSettings.dataRefreshInterval}
              onChange={(e) =>
                setPerformanceSettings({ ...performanceSettings, dataRefreshInterval: Number.parseInt(e.target.value) })
              }
              className="max-w-xs"
            />
            <p className="text-xs text-muted-foreground">
              Set to 0 to disable auto-refresh. Lower values provide more real-time data but may impact performance.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Caching
          </CardTitle>
          <CardDescription>Manage data caching to improve loading times</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="font-medium">Enable Data Caching</Label>
              <p className="text-sm text-muted-foreground">Cache frequently accessed data to reduce server load</p>
            </div>
            <Checkbox
              checked={performanceSettings.enableCaching}
              onCheckedChange={(checked) =>
                setPerformanceSettings({ ...performanceSettings, enableCaching: checked as boolean })
              }
            />
          </div>

          {performanceSettings.enableCaching && (
            <>
              <div className="space-y-2 border-t pt-4">
                <Label htmlFor="cache-timeout">Cache Timeout (minutes)</Label>
                <Input
                  id="cache-timeout"
                  type="number"
                  min="1"
                  max="1440"
                  value={performanceSettings.cacheTimeout}
                  onChange={(e) =>
                    setPerformanceSettings({ ...performanceSettings, cacheTimeout: Number.parseInt(e.target.value) })
                  }
                  className="max-w-xs"
                />
                <p className="text-xs text-muted-foreground">How long cached data remains valid before refresh</p>
              </div>

              <div className="border-t pt-4">
                <Button variant="destructive" size="sm" onClick={() => setClearConfirmOpen(true)} disabled={isClearing}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  {isClearing ? "Clearing..." : "Clear Cache Now"}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Loading Optimization
          </CardTitle>
          <CardDescription>Configure how data is loaded and displayed</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3">
            <Checkbox
              id="lazy-loading"
              checked={performanceSettings.enableLazyLoading}
              onCheckedChange={(checked) =>
                setPerformanceSettings({ ...performanceSettings, enableLazyLoading: checked as boolean })
              }
              className="mt-1"
            />
            <div className="flex-1">
              <Label htmlFor="lazy-loading" className="font-medium cursor-pointer">
                Enable Lazy Loading
              </Label>
              <p className="text-sm text-muted-foreground">Load images and data only when they come into view</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Checkbox
              id="compression"
              checked={performanceSettings.enableCompression}
              onCheckedChange={(checked) =>
                setPerformanceSettings({ ...performanceSettings, enableCompression: checked as boolean })
              }
              className="mt-1"
            />
            <div className="flex-1">
              <Label htmlFor="compression" className="font-medium cursor-pointer">
                Enable Data Compression
              </Label>
              <p className="text-sm text-muted-foreground">Compress data transfers to reduce bandwidth usage</p>
            </div>
          </div>

          <div className="space-y-2 border-t pt-4">
            <Label htmlFor="pagination-size">Default Pagination Size</Label>
            <Input
              id="pagination-size"
              type="number"
              min="10"
              max="100"
              value={performanceSettings.paginationSize}
              onChange={(e) =>
                setPerformanceSettings({ ...performanceSettings, paginationSize: Number.parseInt(e.target.value) })
              }
              className="max-w-xs"
            />
            <p className="text-xs text-muted-foreground">Number of items to display per page in lists and tables</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3 pt-4">
        <Button onClick={handleSaveSettings} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Settings"}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/settings">Cancel</Link>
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

      <DeleteConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        onConfirm={handleClearCache}
        title="Clear Cache"
        description="Are you sure you want to clear all cached data? This may temporarily slow down the application."
        confirmText="Clear Cache"
      />
    </div>
  )
}
