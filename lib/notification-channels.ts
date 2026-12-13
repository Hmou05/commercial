import type { NotificationPreference } from "./types"

/**
 * Browser Desktop Notifications
 */
export async function sendDesktopNotification(
  title: string,
  message?: string,
  options?: NotificationOptions,
): Promise<boolean> {
  if (!("Notification" in window)) {
    console.warn("Desktop notifications not supported")
    return false
  }

  let permission = Notification.permission

  if (permission === "default") {
    permission = await Notification.requestPermission()
  }

  if (permission === "granted") {
    new Notification(title, {
      body: message,
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      tag: "commercial-app",
      ...options,
    })
    return true
  }

  return false
}

/**
 * Play sound alert
 */
export function playSoundAlert(soundType: "info" | "warning" | "urgent" = "info"): void {
  try {
    const audio = new Audio()

    // Map sound types to frequencies for beep generation
    const soundConfig = {
      info: { frequency: 800, duration: 200 },
      warning: { frequency: 600, duration: 300 },
      urgent: { frequency: 400, duration: 500 },
    }

    const config = soundConfig[soundType]

    // Create AudioContext for generating beep sounds
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)

    oscillator.frequency.value = config.frequency
    oscillator.type = "sine"

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + config.duration / 1000)

    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + config.duration / 1000)
  } catch (error) {
    console.error("Error playing sound:", error)
  }
}

/**
 * Send email notification via API
 */
export async function sendEmailNotification(to: string, subject: string, body: string): Promise<boolean> {
  try {
    const response = await fetch("/api/notifications/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, subject, body }),
    })

    return response.ok
  } catch (error) {
    console.error("Error sending email:", error)
    return false
  }
}

/**
 * Send WhatsApp notification via API
 */
export async function sendWhatsAppNotification(phoneNumber: string, message: string): Promise<boolean> {
  try {
    const response = await fetch("/api/notifications/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneNumber, message }),
    })

    return response.ok
  } catch (error) {
    console.error("Error sending WhatsApp:", error)
    return false
  }
}

/**
 * Send notification through all enabled channels based on user preferences
 */
export async function sendMultiChannelNotification(
  userId: number,
  notificationType: string,
  title: string,
  message: string,
  preferences: NotificationPreference[],
): Promise<{ success: boolean; channels: string[] }> {
  const pref = preferences.find((p) => p.notification_type === notificationType) || {
    in_app_enabled: true,
    desktop_enabled: false,
    email_enabled: false,
    whatsapp_enabled: false,
    sound_enabled: false,
  }

  const channels: string[] = []

  // In-app notifications are always created
  if (pref.in_app_enabled) {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        message,
        notification_type: notificationType,
      }),
    })
    channels.push("in_app")
  }

  // Desktop notification
  if (pref.desktop_enabled) {
    const sent = await sendDesktopNotification(title, message)
    if (sent) channels.push("desktop")
  }

  // Sound alert
  if (pref.sound_enabled) {
    const soundType = notificationType.includes("URGENT")
      ? "urgent"
      : notificationType.includes("LOW_STOCK")
        ? "warning"
        : "info"
    playSoundAlert(soundType)
    channels.push("sound")
  }

  // Email notification (requires backend integration)
  if (pref.email_enabled) {
    // This would need user email from the backend
    channels.push("email_pending")
  }

  // WhatsApp notification (requires backend integration)
  if (pref.whatsapp_enabled) {
    // This would need user phone from the backend
    channels.push("whatsapp_pending")
  }

  return { success: true, channels }
}

/**
 * Request desktop notification permission
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!("Notification" in window)) {
    return "denied"
  }

  if (Notification.permission === "default") {
    return await Notification.requestPermission()
  }

  return Notification.permission
}
