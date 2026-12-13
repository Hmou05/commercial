import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "DRAFT":
        return "bg-gray-100 text-gray-800 border-gray-300"
      case "PENDING":
        return "bg-yellow-100 text-yellow-800 border-yellow-300"
      case "SENT":
        return "bg-blue-100 text-blue-800 border-blue-300"
      case "CONFIRMED":
      case "ACCEPTED":
        return "bg-green-100 text-green-800 border-green-300"
      case "DELIVERED":
      case "RECEIVED":
        return "bg-teal-100 text-teal-800 border-teal-300"
      case "INVOICED":
        return "bg-indigo-100 text-indigo-800 border-indigo-300"
      case "PAID":
        return "bg-green-100 text-green-800 border-green-300"
      case "OVERDUE":
        return "bg-red-100 text-red-800 border-red-300"
      case "REJECTED":
      case "CANCELLED":
        return "bg-red-100 text-red-800 border-red-300"
      case "EXPIRED":
        return "bg-orange-100 text-orange-800 border-orange-300"
      default:
        return "bg-gray-100 text-gray-800 border-gray-300"
    }
  }

  return (
    <Badge variant="outline" className={cn("font-medium", getStatusColor(status), className)}>
      {status}
    </Badge>
  )
}
