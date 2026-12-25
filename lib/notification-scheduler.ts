import { query } from "@/lib/db"
import { processNotification } from "./notification-service-server"

export type NotificationType =
  | "PAYMENT_REMINDER"
  | "END_OF_MONTH_INVOICE"
  | "QUOTE_EXPIRY"
  | "LOW_STOCK"
  | "PAYMENT_RECEIVED"

export async function schedulePaymentReminders(userId: string) {
  try {
    // Get user preferences from JSONB settings
    const userSettings = await query<{ settings: any }>(
      `SELECT settings FROM settings WHERE user_id = $1 AND category = 'notifications'`,
      [userId]
    );

    const settings = userSettings.length > 0 ? userSettings[0].settings : {};
    
    // Check if reminders are enabled, default to true
    if (settings.payment_reminders_enabled === false) {
      return { success: true, notificationsScheduled: 0 };
    }

    const daysBefore = settings.payment_reminder_days_before || 3
    const daysAfter = settings.payment_reminder_days_after || 3

    const upcomingInvoices = await query<{
      id: string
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

      await processNotification({
        userId,
        title: `Payment Reminder - ${isOverdue ? "OVERDUE" : "DUE SOON"}`,
        message,
        notificationType: "PAYMENT_REMINDER",
        relatedEntityType: "INVOICE",
        relatedEntityId: invoice.id,
        scheduledFor,
        priority: isOverdue ? "HIGH" : "MEDIUM"
      });
    }

    return { success: true, notificationsScheduled: upcomingInvoices.length }
  } catch (error) {
    console.error("Error scheduling payment reminders:", error)
    throw error
  }
}

export async function scheduleEndOfMonthReminders(userId: string) {
  try {
    const userSettings = await query<{ settings: any }>(
      `SELECT settings FROM settings WHERE user_id = $1 AND category = 'notifications'`,
      [userId]
    );

    const settings = userSettings.length > 0 ? userSettings[0].settings : {};

    if (settings.end_of_month_enabled === false) {
      return { success: true, notificationsScheduled: 0 };
    }

    const now = new Date()
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    const daysUntilEndOfMonth = lastDayOfMonth.getDate() - now.getDate()

    // Schedule if within 5 days of end of month
    if (daysUntilEndOfMonth <= 5 && daysUntilEndOfMonth > 0) {
      const scheduledFor = new Date()
      scheduledFor.setHours(9, 0, 0) // 9 AM

      await processNotification({
        userId,
        title: "End of Month Reminder",
        message: `Reminder: ${daysUntilEndOfMonth} day(s) until end of month. Create customer invoices if needed.`,
        notificationType: "END_OF_MONTH_INVOICE",
        scheduledFor,
      });
    }

    return { success: true }
  } catch (error) {
    console.error("Error scheduling end of month reminders:", error)
    throw error
  }
}

export async function processScheduledNotifications() {
  try {
    // Process all PENDING notifications that are due
    const notifications = await query<{
      id: string
      user_id: string
      notification_type: NotificationType
      title: string
      message: string
      related_entity_type: string
      related_entity_id: string | null
      priority: any
    }>(`
      SELECT 
        sn.id,
        sn.user_id,
        sn.notification_type,
        sn.title,
        sn.message,
        sn.related_entity_type,
        sn.related_entity_id,
        sn.priority
      FROM scheduled_notifications sn
      WHERE sn.status = 'PENDING'
        AND sn.scheduled_for <= NOW()
      ORDER BY sn.scheduled_for ASC
      LIMIT 100
    `)

    for (const scheduledNotif of notifications) {
      try {
        // Send actual notification using our central server service method
        await processNotification({
          userId: scheduledNotif.user_id,
          title: scheduledNotif.title,
          message: scheduledNotif.message,
          notificationType: scheduledNotif.notification_type,
          relatedEntityType: scheduledNotif.related_entity_type,
          relatedEntityId: scheduledNotif.related_entity_id ?? undefined,
          priority: scheduledNotif.priority,
        });

        // Mark as processed
        await query(
          `UPDATE scheduled_notifications SET status = 'PROCESSED', updated_at = NOW() WHERE id = $1`,
          [scheduledNotif.id]
        );
      } catch (err) {
        console.error(`Failed to process scheduled notification ${scheduledNotif.id}`, err);
        await query(
          `UPDATE scheduled_notifications SET status = 'FAILED', error_message = $1, updated_at = NOW() WHERE id = $2`,
          [String(err), scheduledNotif.id]
        );
      }
    }

    return { success: true, notificationsProcessed: notifications.length }
  } catch (error) {
    console.error("Error processing scheduled notifications:", error)
    throw error
  }
}
