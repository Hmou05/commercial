import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { indexingRecommendations } from "@/lib/indexing-strategy"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function PerformancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Performance Optimization</h1>
        <p className="text-muted-foreground">Database optimization and caching strategies</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Database Indexing Strategy</CardTitle>
          <CardDescription>Recommended indexes for optimal query performance</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert className="mb-4">
            <AlertDescription>
              Apply the recommended SQL indexes below to improve query performance. These indexes target the most
              frequently accessed fields and join patterns.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-3">Frequently Searched Fields</h4>
              <div className="flex flex-wrap gap-2">
                {indexingRecommendations.frequently_searched_fields.map((field) => (
                  <Badge key={field} variant="secondary">
                    {field}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">Recommended Composite Indexes</h4>
              <div className="space-y-2">
                {indexingRecommendations.composite_indexes.map((idx, i) => (
                  <div key={i} className="p-3 bg-secondary rounded-lg text-sm">
                    <span className="font-mono text-primary">{idx.table}</span>
                    <span className="text-muted-foreground"> ({idx.fields.join(", ")})</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">SQL to Execute</h4>
              <pre className="p-4 bg-muted rounded-lg text-xs overflow-x-auto whitespace-pre-wrap">
                <code>{indexingRecommendations.recommended_sql}</code>
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Caching Strategy</CardTitle>
          <CardDescription>In-memory caching for frequently accessed data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="p-3 bg-secondary rounded-lg">
              <p className="font-medium mb-1">Dashboard Statistics</p>
              <p className="text-muted-foreground">Cached for 5 minutes to reduce database load</p>
            </div>
            <div className="p-3 bg-secondary rounded-lg">
              <p className="font-medium mb-1">Product Catalog</p>
              <p className="text-muted-foreground">Cached for 1 hour, invalidated on updates</p>
            </div>
            <div className="p-3 bg-secondary rounded-lg">
              <p className="font-medium mb-1">User Sessions</p>
              <p className="text-muted-foreground">Cached until logout or 24-hour expiry</p>
            </div>
            <div className="p-3 bg-secondary rounded-lg">
              <p className="font-medium mb-1">Role Permissions</p>
              <p className="text-muted-foreground">Cached for 30 minutes, cleared on role changes</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Query Optimization Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground list-disc list-inside">
            <li>Use selective field queries instead of SELECT *</li>
            <li>Implement pagination for large result sets (limit to 1000 rows max)</li>
            <li>Use batch queries for multiple IDs instead of individual queries</li>
            <li>Index join keys and frequently filtered columns</li>
            <li>Use prepared statements to prevent SQL injection</li>
            <li>Cache aggregation results with appropriate TTL</li>
            <li>Monitor slow queries and analyze execution plans</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
