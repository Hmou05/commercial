import { query } from "@/lib/db"

export type NotificationType =
  | "PAYMENT_REMINDER"
  | "END_OF_MONTH_INVOICE"
  | "QUOTE_EXPIRY"
  | "LOW_STOCK"
  | "PAYMENT_RECEIVED"

export async function schedulePaymentReminders(userId: number) {
  try {
    const userPrefs = await query<{
      notification_payment_reminder_days_before: number
      notification_payment_reminder_days_after: number
    }>(
      `
      SELECT 
        notification_payment_reminder_days_before,
        notification_payment_reminder_days_after
      FROM user_preferences
      WHERE user_id = $1
    `,
      [userId],
    )

    if (!userPrefs.length) {
      return
    }

    const daysBefore = userPrefs[0].notification_payment_reminder_days_before || 3
    const daysAfter = userPrefs[0].notification_payment_reminder_days_after || 3

    const upcomingInvoices = await query<{
      id: number
      invoice_number: number
      due_date: string
      customer_name: string
      total_ttc: number
    }>(
      `
      SELECT 
        ci.id,
        ci.invoice_number,
        ci.due_date,
        c.name as customer_name,
        ci.total_ttc
      FROM sales_invoices ci
      JOIN customers c ON ci.customer_id = c.id
      WHERE ci.status != 'paid'
        AND ci.due_date IS NOT NULL
        AND ci.created_by = $1
        AND (
          (ci.due_date > NOW() AND ci.due_date <= NOW() + INTERVAL '1 day' * $2)
          OR (ci.due_date < NOW() AND NOW() - ci.due_date <= INTERVAL '1 day' * $3)
        )
    `,
      [userId, daysBefore, daysAfter],
    )

    for (const invoice of upcomingInvoices) {
      const isOverdue = new Date(invoice.due_date) < new Date()
      const message = isOverdue
        ? `Invoice INV-${invoice.invoice_number} from ${invoice.customer_name} is overdue`
        : `Invoice INV-${invoice.invoice_number} from ${invoice.customer_name} due soon`

      const scheduledFor = new Date()
      scheduledFor.setHours(scheduledFor.getHours() + 1)

      await query(
        `
        INSERT INTO scheduled_notifications (
          user_id,
          notification_type,
          title,
          message,
          related_entity_type,
          related_entity_id,
          scheduled_for
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT DO NOTHING
      `,
        [
          userId,
          "PAYMENT_REMINDER",
          `Payment Reminder - ${isOverdue ? "OVERDUE" : "DUE SOON"}`,
          message,
          "INVOICE",
          invoice.id,
          scheduledFor,
        ],
      )
    }

    return { success: true, notificationsScheduled: upcomingInvoices.length }
  } catch (error) {
    console.error("Error scheduling payment reminders:", error)
    throw error
  }
}

export async function scheduleEndOfMonthReminders(userId: number) {
  try {
    const userPrefs = await query<{ notification_end_of_month_enabled: boolean }>(
      `
      SELECT notification_end_of_month_enabled
      FROM user_preferences
      WHERE user_id = $1
    `,
      [userId],
    )

    if (!userPrefs.length || !userPrefs[0].notification_end_of_month_enabled) {
      return
    }

    const now = new Date()
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    const daysUntilEndOfMonth = lastDayOfMonth.getDate() - now.getDate()

    // Schedule if within 5 days of end of month
    if (daysUntilEndOfMonth <= 5 && daysUntilEndOfMonth > 0) {
      const scheduledFor = new Date()
      scheduledFor.setHours(9, 0, 0) // 9 AM

      await query(
        `
        INSERT INTO scheduled_notifications (
          user_id,
          notification_type,
          title,
          message,
          scheduled_for
        ) VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT DO NOTHING
      `,
        [
          userId,
          "END_OF_MONTH_INVOICE",
          "End of Month Reminder",
          `Reminder: ${daysUntilEndOfMonth} day(s) until end of month. Create customer invoices if needed.`,
          scheduledFor,
        ],
      )
    }

    return { success: true }
  } catch (error) {
    console.error("Error scheduling end of month reminders:", error)
    throw error
  }
}

export async function processScheduledNotifications() {
  try {
    const notifications = await query<{
      id: number
      user_id: number
      notification_type: NotificationType
      title: string
      message: string
      related_entity_type: string
      related_entity_id: number
    }>(`
      SELECT 
        sn.id,
        sn.user_id,
        sn.notification_type,
        sn.title,
        sn.message,
        sn.related_entity_type,
        sn.related_entity_id
      FROM scheduled_notifications sn
      WHERE sn.is_sent = false
        AND sn.scheduled_for <= NOW()
      ORDER BY sn.scheduled_for ASC
      LIMIT 100
    `)

    for (const scheduledNotif of notifications) {
      await query(
        `
        INSERT INTO notifications (
          user_id,
          title,
          message,
          notification_type,
          related_entity_type,
          related_entity_id,
          is_read,
          created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, false, NOW())
      `,
        [
          scheduledNotif.user_id,
          scheduledNotif.title,
          scheduledNotif.message,
          scheduledNotif.notification_type,
          scheduledNotif.related_entity_type,
          scheduledNotif.related_entity_id,
        ],
      )

      await query(
        `
        UPDATE scheduled_notifications
        SET is_sent = true, sent_at = NOW()
        WHERE id = $1
      `,
        [scheduledNotif.id],
      )
    }

    return { success: true, notificationsProcessed: notifications.length }
  } catch (error) {
    console.error("Error processing scheduled notifications:", error)
    throw error
  }
}
