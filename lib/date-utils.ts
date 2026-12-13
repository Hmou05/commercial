// Date formatting utilities for dd-mm-yyyy format

import { format, parse, isValid } from "date-fns"

export const DATE_FORMAT = "dd-MM-yyyy"
export const DATETIME_FORMAT = "dd-MM-yyyy HH:mm"
export const TIME_FORMAT = "HH:mm"

/**
 * Format a date to dd-MM-yyyy format
 */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return ""

  try {
    const dateObj = typeof date === "string" ? new Date(date) : date
    if (!isValid(dateObj)) return ""
    return format(dateObj, DATE_FORMAT)
  } catch {
    return ""
  }
}

/**
 * Format a datetime to dd-MM-yyyy HH:mm format
 */
export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return ""

  try {
    const dateObj = typeof date === "string" ? new Date(date) : date
    if (!isValid(dateObj)) return ""
    return format(dateObj, DATETIME_FORMAT)
  } catch {
    return ""
  }
}

/**
 * Parse a date string in dd-MM-yyyy format to Date object
 */
export function parseDate(dateString: string): Date | null {
  if (!dateString) return null

  try {
    const parsed = parse(dateString, DATE_FORMAT, new Date())
    return isValid(parsed) ? parsed : null
  } catch {
    return null
  }
}

/**
 * Convert Date object to ISO string for database
 */
export function toISODate(date: Date | string | null | undefined): string | null {
  if (!date) return null

  try {
    const dateObj = typeof date === "string" ? new Date(date) : date
    return isValid(dateObj) ? dateObj.toISOString() : null
  } catch {
    return null
  }
}

/**
 * Get relative time string (e.g., "2 days ago")
 */
export function getRelativeTime(date: Date | string): string {
  if (!date) return ""

  const dateObj = typeof date === "string" ? new Date(date) : date
  const now = new Date()
  const diffInMs = now.getTime() - dateObj.getTime()
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))

  if (diffInDays === 0) return "Today"
  if (diffInDays === 1) return "Yesterday"
  if (diffInDays < 7) return `${diffInDays} days ago`
  if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`
  if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} months ago`
  return `${Math.floor(diffInDays / 365)} years ago`
}

/**
 * Check if a date is overdue
 */
export function isOverdue(dueDate: Date | string | null | undefined): boolean {
  if (!dueDate) return false

  const dateObj = typeof dueDate === "string" ? new Date(dueDate) : dueDate
  if (!isValid(dateObj)) return false

  const now = new Date()
  now.setHours(0, 0, 0, 0)
  dateObj.setHours(0, 0, 0, 0)

  return dateObj < now
}

/**
 * Calculate days until due date
 */
export function daysUntilDue(dueDate: Date | string | null | undefined): number | null {
  if (!dueDate) return null

  const dateObj = typeof dueDate === "string" ? new Date(dueDate) : dueDate
  if (!isValid(dateObj)) return null

  const now = new Date()
  now.setHours(0, 0, 0, 0)
  dateObj.setHours(0, 0, 0, 0)

  const diffInMs = dateObj.getTime() - now.getTime()
  return Math.ceil(diffInMs / (1000 * 60 * 60 * 24))
}
