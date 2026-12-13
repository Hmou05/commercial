"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, AlertCircle, TrendingUp, Clock, Loader2 } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function InventoryAlerts() {
  const [alerts, setAlerts] = useState<any[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAlerts()
    const interval = setInterval(fetchAlerts, 30000) // Refresh every 30 seconds
    return () => clearInterval(interval)
  }, [])

  const fetchAlerts = async () => {
    try {
      const response = await fetch("/api/inventory-alerts")
      const data = await response.json()
      setAlerts(data.alerts || [])
      setSummary(data.summary)
    } catch (error) {
      console.error("Error fetching alerts:", error)
    } finally {
      setLoading(false)
    }
  }

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "STOCKOUT":
        return <AlertTriangle className="h-4 w-4 text-destructive" />
      case "LOW_STOCK":
        return <AlertCircle className="h-4 w-4 text-orange-500" />
      case "EXPIRING_BATCH":
        return <Clock className="h-4 w-4 text-blue-500" />
      case "OVERSTOCK":
        return <TrendingUp className="h-4 w-4 text-purple-500" />
      default:
        return null
    }
  }

  const getAlertBadge = (type: string) => {
    switch (type) {
      case "STOCKOUT":
        return <Badge variant="destructive">Stockout</Badge>
      case "LOW_STOCK":
        return <Badge variant="secondary">Low Stock</Badge>
      case "EXPIRING_BATCH":
        return <Badge variant="outline">Expiring</Badge>
      case "OVERSTOCK":
        return <Badge>Overstock</Badge>
      default:
        return null
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  const groupedAlerts = {
    stockout: alerts.filter((a) => a.alert_type === "STOCKOUT"),
    lowStock: alerts.filter((a) => a.alert_type === "LOW_STOCK"),
    expiring: alerts.filter((a) => a.alert_type === "EXPIRING_BATCH"),
    overstock: alerts.filter((a) => a.alert_type === "OVERSTOCK"),
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Inventory Alerts</CardTitle>
        <CardDescription>Real-time inventory status monitoring</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Summary Badges */}
          <div className="flex gap-4 flex-wrap">
            {summary?.stockout > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{summary.stockout} items out of stock</AlertDescription>
              </Alert>
            )}
            {summary?.lowStock > 0 && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{summary.lowStock} items low on stock</AlertDescription>
              </Alert>
            )}
            {summary?.expiring > 0 && (
              <Alert>
                <Clock className="h-4 w-4" />
                <AlertDescription>{summary.expiring} batches expiring soon</AlertDescription>
              </Alert>
            )}
          </div>

          {/* Alerts Tabs */}
          {alerts.length > 0 ? (
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="stockout">{summary?.stockout || 0}</TabsTrigger>
                <TabsTrigger value="lowStock">{summary?.lowStock || 0}</TabsTrigger>
                <TabsTrigger value="expiring">{summary?.expiring || 0}</TabsTrigger>
                <TabsTrigger value="overstock">{summary?.overstock || 0}</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="space-y-2 mt-4">
                {alerts.map((alert) => (
                  <AlertRow
                    key={`${alert.alert_type}-${alert.id}`}
                    alert={alert}
                    icon={getAlertIcon(alert.alert_type)}
                    badge={getAlertBadge(alert.alert_type)}
                  />
                ))}
              </TabsContent>

              <TabsContent value="stockout" className="space-y-2 mt-4">
                {groupedAlerts.stockout.map((alert) => (
                  <AlertRow
                    key={alert.id}
                    alert={alert}
                    icon={getAlertIcon("STOCKOUT")}
                    badge={getAlertBadge("STOCKOUT")}
                  />
                ))}
              </TabsContent>

              <TabsContent value="lowStock" className="space-y-2 mt-4">
                {groupedAlerts.lowStock.map((alert) => (
                  <AlertRow
                    key={alert.id}
                    alert={alert}
                    icon={getAlertIcon("LOW_STOCK")}
                    badge={getAlertBadge("LOW_STOCK")}
                  />
                ))}
              </TabsContent>

              <TabsContent value="expiring" className="space-y-2 mt-4">
                {groupedAlerts.expiring.map((alert) => (
                  <AlertRow
                    key={alert.id}
                    alert={alert}
                    icon={getAlertIcon("EXPIRING_BATCH")}
                    badge={getAlertBadge("EXPIRING_BATCH")}
                  />
                ))}
              </TabsContent>

              <TabsContent value="overstock" className="space-y-2 mt-4">
                {groupedAlerts.overstock.map((alert) => (
                  <AlertRow
                    key={alert.id}
                    alert={alert}
                    icon={getAlertIcon("OVERSTOCK")}
                    badge={getAlertBadge("OVERSTOCK")}
                  />
                ))}
              </TabsContent>
            </Tabs>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No inventory alerts</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function AlertRow({ alert, icon, badge }: { alert: any; icon: React.ReactNode; badge: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent transition">
      <div className="flex items-center gap-3 flex-1">
        {icon}
        <div className="flex-1">
          <p className="font-medium text-sm">{alert.product_name}</p>
          <p className="text-xs text-muted-foreground">
            {alert.warehouse_name} • Qty: {alert.current_quantity}
            {alert.minimum_quantity && ` (Min: ${alert.minimum_quantity})`}
            {alert.expiry_date && ` • Expires: ${new Date(alert.expiry_date).toLocaleDateString()}`}
          </p>
        </div>
      </div>
      {badge}
    </div>
  )
}
