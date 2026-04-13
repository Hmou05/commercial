export async function createNotification(
  userId: number,
  title: string,
  message?: string,
  notificationType?: string,
  relatedEntityType?: string,
  relatedEntityId?: string,
) {
  try {
    const response = await fetch("/api/notifications", {
      method: "POST",
      body: JSON.stringify({
        title,
        message,
        notification_type: notificationType,
        related_entity_type: relatedEntityType,
        related_entity_id: relatedEntityId,
      }),
    })

    if (!response.ok) {
      throw new Error("Failed to create notification")
    }

    return await response.json()
  } catch (error) {
    console.error("Error creating notification:", error)
  }
}

export const notificationEvents = {
  LOW_STOCK_ALERT: (productName: string) => ({
    title: "Low Stock Alert",
    message: `${productName} is running low on stock`,
    type: "INVENTORY",
  }),
  PAYMENT_RECEIVED: (amount: number, customer: string) => ({
    title: "Payment Received",
    message: `Payment of ${amount} received from ${customer}`,
    type: "PAYMENT",
  }),
  PAYMENT_DUE: (invoiceNumber: string, dueDate: string) => ({
    title: "Payment Due",
    message: `Invoice ${invoiceNumber} is due on ${dueDate}`,
    type: "PAYMENT",
  }),
  ORDER_CONFIRMED: (orderNumber: string) => ({
    title: "Order Confirmed",
    message: `Purchase order ${orderNumber} has been confirmed`,
    type: "ORDER",
  }),
  QUOTE_EXPIRED: (quoteNumber: string) => ({
    title: "Quote Expired",
    message: `Quote ${quoteNumber} has expired`,
    type: "QUOTE",
  }),
}
