import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

export default async function SystemSettingsPage() {
  const session = await getSession()
  if (!session) redirect("/login")

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Settings</h1>
        <p className="text-muted-foreground">Configure your company and system information</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Company Information</CardTitle>
          <CardDescription>Basic company details</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="company-name">Company Name</Label>
                <Input id="company-name" placeholder="Your company name" />
              </div>
              <div>
                <Label htmlFor="company-email">Email</Label>
                <Input id="company-email" type="email" placeholder="contact@company.com" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" placeholder="+1 (555) 000-0000" />
              </div>
              <div>
                <Label htmlFor="tax-id">Tax ID</Label>
                <Input id="tax-id" placeholder="Tax identification number" />
              </div>
            </div>

            <div>
              <Label htmlFor="address">Address</Label>
              <Textarea id="address" placeholder="Company address" rows={3} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" placeholder="City" />
              </div>
              <div>
                <Label htmlFor="country">Country</Label>
                <Input id="country" placeholder="Country" />
              </div>
            </div>

            <Button className="w-full">Save Settings</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Business Settings</CardTitle>
          <CardDescription>Configure business rules and defaults</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="default-currency">Default Currency</Label>
                <Input id="default-currency" placeholder="USD" defaultValue="USD" />
              </div>
              <div>
                <Label htmlFor="fiscal-year">Fiscal Year Start</Label>
                <Input id="fiscal-year" type="date" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="invoice-prefix">Invoice Number Prefix</Label>
                <Input id="invoice-prefix" placeholder="INV" defaultValue="INV" />
              </div>
              <div>
                <Label htmlFor="quote-prefix">Quote Number Prefix</Label>
                <Input id="quote-prefix" placeholder="QT" defaultValue="QT" />
              </div>
            </div>

            <Button className="w-full">Save Settings</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
