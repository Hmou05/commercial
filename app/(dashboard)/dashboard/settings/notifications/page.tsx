"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Bell, Volume2, Monitor } from "lucide-react"
import Link from "next/link"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"
import { requestNotificationPermission } from "@/lib/notification-channels"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function NotificationsPage() {
  const [preferences, setPreferences] = useState<any[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [desktopPermission, setDesktopPermission] = useState<NotificationPermission>("default")
  const [alertOpen, setAlertOpen] = useState(false)
  const [alertContent, setAlertContent] = useState({ title: "", description: "" })

  useEffect(() => {
    loadPreferences()
    if ("Notification" in window) {
      setDesktopPermission(Notification.permission)
    }
  }, [])

  async function loadPreferences() {
    try {
      const response = await fetch("/api/notifications/preferences")
      if (response.ok) {
        const data = await response.json()
        setPreferences(data.data || [])
      }
    } catch (error) {
      console.error("Error loading preferences:", error)
    }
  }

  function showAlert(title: string, description: string) {
    setAlertContent({ title, description })
    setAlertOpen(true)
  }

  async function handleRequestPermission() {
    const permission = await requestNotificationPermission()
    setDesktopPermission(permission)
    if (permission === "granted") {
      showAlert("Success", "Desktop notifications enabled!")
    } else {
      showAlert("Error", "Desktop notifications were denied")
    }
  }

  function toggleChannel(notifType: string, channel: string) {
    setPreferences((prev) => {
      const existing = prev.find((p) => p.notification_type === notifType)
      if (existing) {
        return prev.map((p) =>
          p.notification_type === notifType ? { ...p, [`${channel}_enabled`]: !p[`${channel}_enabled`] } : p,
        )
      } else {
        return [
          ...prev,
          {
            notification_type: notifType,
            in_app_enabled: true,
            desktop_enabled: false,
            sound_enabled: false,
            [`${channel}_enabled`]: true,
          },
        ]
      }
    })
  }

  function isChannelEnabled(notifType: string, channel: string): boolean {
    const pref = preferences.find((p) => p.notification_type === notifType)
    return pref?.[`${channel}_enabled`] ?? channel === "in_app"
  }

  async function savePreferences() {
    setIsSaving(true)
    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      })

      if (response.ok) {
        showAlert("Success", "Notification preferences saved!")
      } else {
        showAlert("Error", "Failed to save preferences")
      }
    } catch (error) {
      console.error("Error saving preferences:", error)
      showAlert("Error", "Failed to save preferences")
    } finally {
      setIsSaving(false)
    }
  }

  async function toggleAllChannels(channel: string, enabled: boolean) {
    setPreferences((prev) => {
      return notificationTypes.map((notifType) => {
        const existing = prev.find((p) => p.notification_type === notifType.id)
        if (existing) {
          return { ...existing, [`${channel}_enabled`]: enabled }
        } else {
          return {
            notification_type: notifType.id,
            in_app_enabled: true,
            desktop_enabled: channel === "desktop" ? enabled : false,
            sound_enabled: channel === "sound" ? enabled : false,
          }
        }
      })
    })
  }

  const notificationTypes = [
    { id: "PAYMENT_DUE", label: "Payment Due Reminders", description: "Notify about upcoming invoice payments" },
    { id: "PAYMENT_OVERDUE", label: "Overdue Payments", description: "Alert when invoices are overdue" },
    { id: "LOW_STOCK", label: "Low Stock Alerts", description: "Notify when products are running low" },
    { id: "STOCKOUT", label: "Stock Out Alerts", description: "Critical alert when items are out of stock" },
    { id: "INVOICE_CREATED", label: "Invoice Created", description: "Notify when new invoices are generated" },
    { id: "QUOTE_EXPIRED", label: "Quote Expiration", description: "Alert when quotes expire" },
    { id: "TASK_ASSIGNED", label: "Task Assigned", description: "Notify when tasks are assigned to you" },
    { id: "DOCUMENT_APPROVED", label: "Document Approved", description: "Notify when documents are approved" },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/settings">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <PageHeader title="Notification Settings" description="Configure how and when you receive notifications" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Desktop Notifications</CardTitle>
          <CardDescription>Enable browser desktop notifications for instant alerts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Permission Status</p>
              <p className="text-xs text-muted-foreground mt-1">
                {desktopPermission === "granted" && "Desktop notifications are enabled"}
                {desktopPermission === "denied" && "Desktop notifications are blocked"}
                {desktopPermission === "default" && "Desktop notifications not yet configured"}
              </p>
            </div>
            {desktopPermission !== "granted" && (
              <Button onClick={handleRequestPermission} size="sm">
                Enable Desktop Notifications
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quick Controls</CardTitle>
          <CardDescription>Enable or disable notification channels globally</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <Label className="text-base font-medium">Desktop Notifications</Label>
                <p className="text-sm text-muted-foreground">Show browser notifications</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleAllChannels("desktop", true)}
                  disabled={desktopPermission !== "granted"}
                >
                  Enable All
                </Button>
                <Button variant="outline" size="sm" onClick={() => toggleAllChannels("desktop", false)}>
                  Disable All
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base font-medium">Sound Alerts</Label>
                <p className="text-sm text-muted-foreground">Play sound when notifications arrive</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => toggleAllChannels("sound", true)}>
                  Enable All
                </Button>
                <Button variant="outline" size="sm" onClick={() => toggleAllChannels("sound", false)}>
                  Disable All
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notification Channels</CardTitle>
          <CardDescription>Choose how you want to receive each type of notification</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {notificationTypes.map((notif) => (
              <div key={notif.id} className="border-b pb-4 last:border-0">
                <h4 className="font-medium mb-2">{notif.label}</h4>
                <p className="text-sm text-muted-foreground mb-3">{notif.description}</p>

                <div className="grid grid-cols-3 gap-3">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`${notif.id}-in_app`}
                      checked={isChannelEnabled(notif.id, "in_app")}
                      onCheckedChange={() => toggleChannel(notif.id, "in_app")}
                    />
                    <Label htmlFor={`${notif.id}-in_app`} className="text-sm flex items-center gap-1 cursor-pointer">
                      <Bell className="h-3 w-3" />
                      In-App
                    </Label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`${notif.id}-desktop`}
                      checked={isChannelEnabled(notif.id, "desktop")}
                      onCheckedChange={() => toggleChannel(notif.id, "desktop")}
                      disabled={desktopPermission !== "granted"}
                    />
                    <Label htmlFor={`${notif.id}-desktop`} className="text-sm flex items-center gap-1 cursor-pointer">
                      <Monitor className="h-3 w-3" />
                      Desktop
                    </Label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`${notif.id}-sound`}
                      checked={isChannelEnabled(notif.id, "sound")}
                      onCheckedChange={() => toggleChannel(notif.id, "sound")}
                    />
                    <Label htmlFor={`${notif.id}-sound`} className="text-sm flex items-center gap-1 cursor-pointer">
                      <Volume2 className="h-3 w-3" />
                      Sound
                    </Label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3 pt-4">
        <Button onClick={savePreferences} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Preferences"}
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
    </div>
  )
}
