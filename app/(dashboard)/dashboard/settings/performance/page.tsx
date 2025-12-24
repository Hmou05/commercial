"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeft, Zap, Database, RefreshCw, Trash2 } from "lucide-react"
import Link from "next/link"

export default function PerformanceSettingsPage() {
  const [isSaving, setIsSaving] = useState(false)
  const [isClearing, setIsClearing] = useState(false)

  const [performanceSettings, setPerformanceSettings] = useState({
    dataRefreshInterval: 30,
    enableCaching: true,
    cacheTimeout: 60,
    enableLazyLoading: true,
    paginationSize: 20,
    enableCompression: true,
    enableIndexing: true,
  })

  async function handleSaveSettings() {
    setIsSaving(true)
    try {
      const response = await fetch("/api/settings/performance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(performanceSettings),
      })

      if (response.ok) {
        alert("Performance settings saved successfully")
      } else {
        alert("Failed to save performance settings")
      }
    } catch (error) {
      console.error("Error saving settings:", error)
      alert("Failed to save settings")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleClearCache() {
    if (!confirm("Are you sure you want to clear all cached data? This may temporarily slow down the application.")) {
      return
    }

    setIsClearing(true)
    try {
      const response = await fetch("/api/settings/clear-cache", {
        method: "POST",
      })

      if (response.ok) {
        alert("Cache cleared successfully")
      } else {
        alert("Failed to clear cache")
      }
    } catch (error) {
      console.error("Error clearing cache:", error)
      alert("Failed to clear cache")
    } finally {
      setIsClearing(false)
    }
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
          <h1 className="text-2xl font-bold">Performance Settings</h1>
          <p className="text-muted-foreground">Optimize application performance and data loading</p>
        </div>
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
                <Button variant="destructive" size="sm" onClick={handleClearCache} disabled={isClearing}>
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

      <Card>
        <CardHeader>
          <CardTitle>Database Optimization</CardTitle>
          <CardDescription>Advanced database performance settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3">
            <Checkbox
              id="indexing"
              checked={performanceSettings.enableIndexing}
              onCheckedChange={(checked) =>
                setPerformanceSettings({ ...performanceSettings, enableIndexing: checked as boolean })
              }
              className="mt-1"
            />
            <div className="flex-1">
              <Label htmlFor="indexing" className="font-medium cursor-pointer">
                Enable Database Indexing
              </Label>
              <p className="text-sm text-muted-foreground">
                Use database indexes to speed up search and filter operations
              </p>
            </div>
          </div>

          <div className="p-4 border rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">
              Database indexes are already configured in the schema. This setting ensures they are utilized effectively.
            </p>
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
    </div>
  )
}
