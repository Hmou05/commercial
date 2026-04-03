"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeft, Lock, Shield, Key, Clock, Loader2 } from "lucide-react"
import Link from "next/link"
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"
import { Badge } from "@/components/ui/badge"
import { useSettings } from "@/app/providers/settings-context"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function SecuritySettingsPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)
  const [alertContent, setAlertContent] = useState({ title: "", description: "" })
  const { refreshSettings } = useSettings()

  const [securitySettings, setSecuritySettings] = useState({
    twoFactorEnabled: false,
    sessionTimeout: 30,
    requirePasswordChange: false,
    passwordMinLength: 8,
    passwordRequireSpecialChar: true,
    passwordRequireNumber: true,
    passwordRequireUppercase: true,
  })

  useEffect(() => {
    loadSettings()
  }, [])

  async function loadSettings() {
    try {
      const response = await fetch("/api/settings?category=security")
      if (response.ok) {
        const data = await response.json()
        if (data.data) setSecuritySettings(data.data)
      }
    } catch (error) {
      console.error("Error loading settings:", error)
    } finally {
      setIsLoading(false)
    }
  }

  function showAlert(title: string, description: string) {
    setAlertContent({ title, description })
    setAlertOpen(true)
  }

  async function handleChangePassword() {
    if (newPassword !== confirmPassword) {
      showAlert("Error", "Passwords do not match")
      return
    }

    if (newPassword.length < 8) {
      showAlert("Error", "Password must be at least 8 characters")
      return
    }

    setIsSaving(true)
    try {
      const response = await fetch("/api/settings/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      })

      if (response.ok) {
        showAlert("Success", "Password changed successfully")
        setCurrentPassword("")
        setNewPassword("")
        setConfirmPassword("")
      } else {
        const data = await response.json()
        showAlert("Error", data.error || "Failed to change password")
      }
    } catch (error) {
      console.error("Error changing password:", error)
      showAlert("Error", "Failed to change password")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveSettings() {
    setIsSaving(true)
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: "security", settings: securitySettings }),
      })

      if (response.ok) {
        showAlert("Success", "Security settings saved successfully")
        await refreshSettings()
      } else {
        showAlert("Error", "Failed to save security settings")
      }
    } catch (error) {
      console.error("Error saving settings:", error)
      showAlert("Error", "Failed to save settings")
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/settings">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <PageHeader title="Security Settings" description="Manage your account security and password" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Change Password
          </CardTitle>
          <CardDescription>Update your password to keep your account secure</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current-password">Current Password</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-password">New Password</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
            />
            <p className="text-xs text-muted-foreground">
              Password must be at least 8 characters with uppercase, number, and special character
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm New Password</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
            />
          </div>

          <Button onClick={handleChangePassword} disabled={isSaving || !currentPassword || !newPassword}>
            {isSaving ? "Changing..." : "Change Password"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Two-Factor Authentication
          </CardTitle>
          <CardDescription>Add an extra layer of security to your account</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Enable Two-Factor Authentication</p>
              <p className="text-sm text-muted-foreground">Require a verification code in addition to your password</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={securitySettings.twoFactorEnabled ? "default" : "secondary"}>
                {securitySettings.twoFactorEnabled ? "Enabled" : "Disabled"}
              </Badge>
              <Checkbox
                checked={securitySettings.twoFactorEnabled}
                onCheckedChange={(checked) =>
                  setSecuritySettings({ ...securitySettings, twoFactorEnabled: checked as boolean })
                }
              />
            </div>
          </div>
          {securitySettings.twoFactorEnabled && (
            <div className="p-4 border rounded-lg bg-muted/50">
              <p className="text-sm">
                Two-factor authentication setup will be implemented here. This typically involves scanning a QR code
                with an authenticator app.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Session Management
          </CardTitle>
          <CardDescription>Control how long you stay logged in</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="session-timeout">Session Timeout (minutes)</Label>
            <Input
              id="session-timeout"
              type="number"
              min="5"
              max="480"
              value={securitySettings.sessionTimeout}
              onChange={(e) =>
                setSecuritySettings({ ...securitySettings, sessionTimeout: Number.parseInt(e.target.value) })
              }
              className="max-w-xs"
            />
            <p className="text-xs text-muted-foreground">Automatically log out after this many minutes of inactivity</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Password Policy
          </CardTitle>
          <CardDescription>Set password requirements for your account</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3">
            <Checkbox
              id="password-special"
              checked={securitySettings.passwordRequireSpecialChar}
              onCheckedChange={(checked) =>
                setSecuritySettings({ ...securitySettings, passwordRequireSpecialChar: checked as boolean })
              }
              className="mt-1"
            />
            <div className="flex-1">
              <Label htmlFor="password-special" className="font-medium cursor-pointer">
                Require special characters
              </Label>
              <p className="text-sm text-muted-foreground">Password must contain at least one special character</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Checkbox
              id="password-number"
              checked={securitySettings.passwordRequireNumber}
              onCheckedChange={(checked) =>
                setSecuritySettings({ ...securitySettings, passwordRequireNumber: checked as boolean })
              }
              className="mt-1"
            />
            <div className="flex-1">
              <Label htmlFor="password-number" className="font-medium cursor-pointer">
                Require numbers
              </Label>
              <p className="text-sm text-muted-foreground">Password must contain at least one number</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Checkbox
              id="password-uppercase"
              checked={securitySettings.passwordRequireUppercase}
              onCheckedChange={(checked) =>
                setSecuritySettings({ ...securitySettings, passwordRequireUppercase: checked as boolean })
              }
              className="mt-1"
            />
            <div className="flex-1">
              <Label htmlFor="password-uppercase" className="font-medium cursor-pointer">
                Require uppercase letters
              </Label>
              <p className="text-sm text-muted-foreground">Password must contain at least one uppercase letter</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password-min-length">Minimum Password Length</Label>
            <Input
              id="password-min-length"
              type="number"
              min="8"
              max="32"
              value={securitySettings.passwordMinLength}
              onChange={(e) =>
                setSecuritySettings({ ...securitySettings, passwordMinLength: Number.parseInt(e.target.value) })
              }
              className="max-w-xs"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3 pt-4">
        <Button onClick={handleSaveSettings} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Settings"}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/settings">Cancel</Link>
        </Button>
      </div>

      <AlertDialog open={alertOpen} onOpenChange={setAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{alertContent.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {alertContent.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setAlertOpen(false)}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
