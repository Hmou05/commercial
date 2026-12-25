import { query, queryOne } from "./db";
import { notificationEvents } from "./notification-service";

export interface SendNotificationOptions {
  userId: string;
  title: string;
  message?: string;
  notificationType?: string;
  relatedEntityType?: string;
  relatedEntityId?: number | string;
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  scheduledFor?: Date;
}

export async function processNotification(options: SendNotificationOptions) {
  const {
    userId,
    title,
    message,
    notificationType = "SYSTEM",
    relatedEntityType,
    relatedEntityId,
    priority = "LOW",
    scheduledFor,
  } = options;

  if (scheduledFor && scheduledFor > new Date()) {
    // Insert into scheduled_notifications
    await query(
      `INSERT INTO scheduled_notifications (
        user_id, title, message, notification_type, related_entity_type, related_entity_id, priority, scheduled_for, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PENDING')`,
      [
        userId,
        title,
        message || null,
        notificationType,
        relatedEntityType || null,
        relatedEntityId != null ? String(relatedEntityId) : null,
        priority,
        scheduledFor,
      ]
    );
    return { success: true, scheduled: true };
  }

  // Check user preferences
  const prefs = await queryOne<{ in_app_enabled: boolean; email_enabled: boolean; whatsapp_enabled: boolean }>(
    `SELECT in_app_enabled, email_enabled, whatsapp_enabled FROM notification_preference WHERE user_id = $1 AND notification_type = $2`,
    [userId, notificationType]
  );

  const inAppEnabled = prefs ? prefs.in_app_enabled : true;

  if (inAppEnabled) {
    await query(
      `INSERT INTO notification (
        user_id, title, message, notification_type, related_entity_type, related_entity_id, priority
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        userId,
        title,
        message || null,
        notificationType,
        relatedEntityType || null,
        relatedEntityId != null ? String(relatedEntityId) : null,
        priority,
      ]
    );
  }

  // Mocked out Email/WhatsApp sending based on user preferences
  if (prefs?.email_enabled) {
    console.log(`[Email Service] Sending email to user ${userId} | ${title}: ${message}`);
  }

  if (prefs?.whatsapp_enabled) {
    console.log(`[WhatsApp Service] Sending message to user ${userId} | ${title}: ${message}`);
  }

  return { success: true, scheduled: false, delivered: inAppEnabled };
}

export async function triggerNotificationEvent(
  userId: string,
  eventName: keyof typeof notificationEvents,
  params: any[],
  options?: {
    relatedEntityType?: string;
    relatedEntityId?: number | string;
    scheduledFor?: Date;
    priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  }
) {
  const eventFactory = notificationEvents[eventName] as (...args: any[]) => any;
  if (!eventFactory) {
    throw new Error(`Invalid notification event: ${eventName}`);
  }

  const { title, message, type } = eventFactory(...params);

  return processNotification({
    userId,
    title,
    message,
    notificationType: type,
    ...options,
  });
}
