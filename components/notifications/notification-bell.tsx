"use client"

import { useEffect, useRef, useState } from "react"
import { Bell, X, Check, AlertCircle, Info, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { formatDateTime } from "@/lib/date-utils"
import { isKnownSound, playNotificationSound, defaultSoundFor } from "@/lib/notification-sounds"

interface Notification {
  id: string
  title: string
  message?: string
  notification_type?:
  | "PAYMENT_DUE"
  | "LOW_STOCK"
  | "INVOICE_REMINDER"
  | "TASK_ASSIGNED"
  | "DOCUMENT_APPROVED"
  | "SYSTEM_ALERT"
  related_entity_type?: string
  related_entity_id?: string
  is_read: boolean
  created_at: string
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
}

export function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [open, setOpen] = useState(false)
  const [lastCount, setLastCount] = useState(0)
  const soundRef = useRef<{ sound?: string; volume: number }>({ volume: 0.5 })

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30000)

    // The sound the user chose in Settings (key + volume).
    fetch("/api/settings?category=notifications")
      .then((r) => (r.ok ? r.json() : ({ data: {} } as any)))
      .then((d) => {
        const data = d?.data ?? {}
        soundRef.current = {
          sound: isKnownSound(data.sound) ? data.sound : undefined,
          volume: typeof data.volume === "number" ? data.volume : 0.5,
        }
      })
      .catch(() => {})

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const unreadCount = notifications.filter((n) => !n.is_read).length
    if (unreadCount > lastCount && lastCount > 0) {
      const hasUrgent = notifications.some((n) => !n.is_read && n.priority === "URGENT")
      const hasWarning = notifications.some((n) => !n.is_read && n.notification_type === "LOW_STOCK")

      const kind = hasUrgent ? "urgent" : hasWarning ? "warning" : "info"
      const { sound, volume } = soundRef.current
      playNotificationSound(sound ?? defaultSoundFor(kind), volume)
    }
    setLastCount(unreadCount)
  }, [notifications])

  const fetchNotifications = async () => {
    try {
      const response = await fetch("/api/notifications")
      const data = await response.json()
      setNotifications(data.data || [])
    } catch (error) {
      console.error("Error fetching notifications:", error)
    }
  }

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await fetch(`/api/notifications/${notificationId}`, {
        method: "PATCH",
        body: JSON.stringify({ is_read: true }),
      })
      setNotifications(notifications.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n)))
    } catch (error) {
      console.error("Error marking notification as read:", error)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      const unread = notifications.filter((n) => !n.is_read)
      await Promise.all(
        unread.map((n) =>
          fetch(`/api/notifications/${n.id}`, {
            method: "PATCH",
            body: JSON.stringify({ is_read: true }),
          }),
        ),
      )
      setNotifications(notifications.map((n) => ({ ...n, is_read: true })))
    } catch (error) {
      console.error("Error marking all as read:", error)
    }
  }

  const handleClear = async (notificationId: string) => {
    try {
      await fetch(`/api/notifications/${notificationId}`, {
        method: "DELETE",
      })
      setNotifications(notifications.filter((n) => n.id !== notificationId))
    } catch (error) {
      console.error("Error clearing notification:", error)
    }
  }

  function getNotificationIcon(type?: string) {
    switch (type) {
      case "PAYMENT_DUE":
      case "INVOICE_REMINDER":
        return <AlertCircle className="h-4 w-4 text-orange-500" />
      case "LOW_STOCK":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "TASK_ASSIGNED":
      case "DOCUMENT_APPROVED":
        return <Info className="h-4 w-4 text-blue-500" />
      default:
        return <Bell className="h-4 w-4 text-muted-foreground" />
    }
  }

  function getPriorityColor(priority?: string) {
    switch (priority) {
      case "URGENT":
        return "destructive"
      case "HIGH":
        return "default"
      case "MEDIUM":
        return "secondary"
      default:
        return "outline"
    }
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" data-notification-bell>
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center font-semibold">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 max-h-[32rem] overflow-y-auto">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">Notifications</h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <>
                  <Badge variant="destructive">{unreadCount} new</Badge>
                  <Button size="sm" variant="ghost" onClick={handleMarkAllAsRead} className="text-xs">
                    Mark all read
                  </Button>
                </>
              )}
            </div>
          </div>

          {notifications.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">No notifications</p>
              <p className="text-xs text-muted-foreground mt-1">You're all caught up!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-lg border transition-colors ${notification.is_read ? "bg-background border-border" : "bg-accent/50 border-primary/20 shadow-sm"
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">{getNotificationIcon(notification.notification_type)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <p className={`text-sm font-medium ${!notification.is_read ? "font-semibold" : ""}`}>
                          {notification.title}
                        </p>
                        {notification.priority && notification.priority !== "LOW" && (
                          <Badge variant={getPriorityColor(notification.priority) as any} className="text-xs shrink-0">
                            {notification.priority}
                          </Badge>
                        )}
                      </div>
                      {notification.message && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{notification.message}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-2">{formatDateTime(notification.created_at)}</p>
                    </div>
                    <button
                      onClick={() => handleClear(notification.id)}
                      className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {!notification.is_read && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="w-full mt-2 text-xs"
                      onClick={() => handleMarkAsRead(notification.id)}
                    >
                      <Check className="h-3 w-3 mr-1" />
                      Mark as Read
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
