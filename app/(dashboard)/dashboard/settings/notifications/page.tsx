"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Bell, Mail, MessageSquare, Volume2, Monitor } from "lucide-react"
import Link from "next/link"
import { requestNotificationPermission } from "@/lib/notification-channels"
import { toast } from "@/components/ui/use-toast"

export default function NotificationsPage() {
  const [settings, setSettings] = useState({
    emailEnabled: true,
    paymentReminderDaysBefore: 3,
    paymentReminderDaysAfter: 3,
    endOfMonthEnabled: true,
    lowStock: true,
    stockout: true,
    paymentReceived: true,
    paymentDue: true,
    paymentOverdue: true,
    quoteExpired: true,
  })
  const [preferences, setPreferences] = useState<any[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [desktopPermission, setDesktopPermission] = useState<NotificationPermission>("default")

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

  async function handleSave() {
    setIsSaving(true)
    try {
      const response = await fetch("/api/settings/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      })

      if (response.ok) {
        toast.success("Settings saved successfully")
      } else {
        toast.error("Failed to save settings")
      }
    } catch (error) {
      console.error("Error saving settings:", error)
      toast.error("Failed to save settings")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleRequestPermission() {
    const permission = await requestNotificationPermission()
    setDesktopPermission(permission)
    if (permission === "granted") {
      toast.success("Desktop notifications enabled!")
    } else {
      toast.error("Desktop notifications were denied")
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
            email_enabled: false,
            whatsapp_enabled: false,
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
        toast.success("Notification preferences saved!")
      } else {
        toast.error("Failed to save preferences")
      }
    } catch (error) {
      console.error("Error saving preferences:", error)
      toast.error("Failed to save preferences")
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
            email_enabled: channel === "email" ? enabled : false,
            whatsapp_enabled: channel === "whatsapp" ? enabled : false,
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

  const notificationCategories = [
    {
      category: "Inventory Alerts",
      items: [
        { id: "low_stock", label: "Low stock alerts", description: "Notify when products are low on stock" },
        { id: "stockout", label: "Stockout alerts", description: "Notify when products are out of stock" },
      ],
    },
    {
      category: "Payment Alerts",
      items: [
        { id: "paymentReceived", label: "Payment received", description: "Notify when payments are received" },
        { id: "paymentDue", label: "Payment due", description: "Notify about upcoming payment due dates" },
        { id: "paymentOverdue", label: "Payment overdue", description: "Notify about overdue payments" },
      ],
    },
    {
      category: "Quote Management",
      items: [{ id: "quoteExpired", label: "Quote expired", description: "Notify when quotes expire" }],
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/settings">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Notification Settings</h1>
          <p className="text-muted-foreground">Configure how and when you receive notifications</p>
        </div>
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
          <CardTitle>External Services Control</CardTitle>
          <CardDescription>Enable or disable external notification channels globally</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <Label className="text-base font-medium">Email Notifications</Label>
                <p className="text-sm text-muted-foreground">Send notifications via email</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => toggleAllChannels("email", true)}>
                  Enable All
                </Button>
                <Button variant="outline" size="sm" onClick={() => toggleAllChannels("email", false)}>
                  Disable All
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <Label className="text-base font-medium">WhatsApp Notifications</Label>
                <p className="text-sm text-muted-foreground">Send notifications via WhatsApp</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => toggleAllChannels("whatsapp", true)}>
                  Enable All
                </Button>
                <Button variant="outline" size="sm" onClick={() => toggleAllChannels("whatsapp", false)}>
                  Disable All
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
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

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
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
                      id={`${notif.id}-email`}
                      checked={isChannelEnabled(notif.id, "email")}
                      onCheckedChange={() => toggleChannel(notif.id, "email")}
                    />
                    <Label htmlFor={`${notif.id}-email`} className="text-sm flex items-center gap-1 cursor-pointer">
                      <Mail className="h-3 w-3" />
                      Email
                    </Label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`${notif.id}-whatsapp`}
                      checked={isChannelEnabled(notif.id, "whatsapp")}
                      onCheckedChange={() => toggleChannel(notif.id, "whatsapp")}
                    />
                    <Label htmlFor={`${notif.id}-whatsapp`} className="text-sm flex items-center gap-1 cursor-pointer">
                      <MessageSquare className="h-3 w-3" />
                      WhatsApp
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

      <Card>
        <CardHeader>
          <CardTitle>Advanced Payment Reminders</CardTitle>
          <CardDescription>Automatically get reminded about upcoming and overdue payments</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="email-enabled">Enable Email Notifications</Label>
              <p className="text-sm text-muted-foreground mt-1">Receive notification reminders via email</p>
            </div>
            <Checkbox
              id="email-enabled"
              checked={settings.emailEnabled}
              onCheckedChange={(checked) => setSettings({ ...settings, emailEnabled: checked as boolean })}
            />
          </div>

          <div className="border-t pt-4">
            <Label htmlFor="days-before">Days Before Due Date</Label>
            <Input
              id="days-before"
              type="number"
              min="1"
              max="30"
              value={settings.paymentReminderDaysBefore}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  paymentReminderDaysBefore: Number.parseInt(e.target.value),
                })
              }
              className="mt-2 max-w-xs"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Receive a reminder this many days before an invoice is due
            </p>
          </div>

          <div className="border-t pt-4">
            <Label htmlFor="days-after">Days After Due Date</Label>
            <Input
              id="days-after"
              type="number"
              min="1"
              max="30"
              value={settings.paymentReminderDaysAfter}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  paymentReminderDaysAfter: Number.parseInt(e.target.value),
                })
              }
              className="mt-2 max-w-xs"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Continue receiving reminders this many days after an invoice is overdue
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>End of Month Reminders</CardTitle>
          <CardDescription>Get reminded to create invoices at the end of the month</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3">
            <Checkbox
              id="end-of-month"
              checked={settings.endOfMonthEnabled}
              onCheckedChange={(checked) => setSettings({ ...settings, endOfMonthEnabled: checked as boolean })}
              className="mt-1"
            />
            <div className="flex-1">
              <Label htmlFor="end-of-month" className="font-medium cursor-pointer">
                Enable End of Month Reminders
              </Label>
              <p className="text-sm text-muted-foreground">
                Reminder: 5 days before end of month to create customer invoices
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification categories */}
      {notificationCategories.map((category) => (
        <Card key={category.category}>
          <CardHeader>
            <CardTitle>{category.category}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {category.items.map((item) => (
              <div key={item.id} className="flex items-start gap-3">
                <Checkbox
                  id={item.id}
                  checked={(settings as any)[item.id] || false}
                  onCheckedChange={(checked) => setSettings({ ...settings, [item.id]: checked as boolean })}
                  className="mt-1"
                />
                <div className="flex-1">
                  <Label htmlFor={item.id} className="font-medium cursor-pointer">
                    {item.label}
                  </Label>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}

      <div className="flex gap-3 pt-4">
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Basic Settings"}
        </Button>
        <Button onClick={savePreferences} disabled={isSaving} variant="secondary">
          {isSaving ? "Saving..." : "Save Channel Preferences"}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/settings">Cancel</Link>
        </Button>
      </div>
    </div>
  )
}
