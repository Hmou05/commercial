"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Users, Shield, Plus, Trash2, Pencil, Search } from "lucide-react"
import { formatDate } from "@/lib/date-utils"
import { toast } from "sonner"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"

interface UserWithRole {
  id: number
  firstName: string
  lastName: string
  name: string
  username: string
  email: string
  role: string
  created_at: string
  role_name?: string
  is_active?: boolean
}

interface RoleWithPermissions {
  id: number
  name: string
  description: string | null
  permissions: Array<{
    id: number
    resource: string
    action: string
    description: string | null
  }>
}

interface Props {
  users: UserWithRole[]
  roles: RoleWithPermissions[]
}

export function UsersManagementClient({ users: initialUsers, roles }: Props) {
  const router = useRouter()
  const [users, setUsers] = useState(initialUsers)
  const [isAddUserOpen, setIsAddUserOpen] = useState(false)
  const [isEditUserOpen, setIsEditUserOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserWithRole | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const filteredUsers = users.filter(
    (user) =>
      (user.firstName + " " + user.lastName).toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.username?.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  async function handleDeactivateUser() {
    if (!deleteId) return

    try {
      const response = await fetch(`/api/users/${deleteId}`, { method: "DELETE" })
      if (response.ok) {
        setUsers(users.map(u => u.id === deleteId ? { ...u, is_active: false } : u))
        toast.success("User deactivated")
        router.refresh()
      } else {
        const data = await response.json()
        toast.error(data.error || "Failed to deactivate user")
      }
    } catch (error) {
      toast.error("Error deactivating user")
    } finally {
      setDeleteId(null)
    }
  }

  function handleEditUser(user: UserWithRole) {
    setEditingUser(user)
    setIsEditUserOpen(true)
  }

  async function handleActivateUser(id: number) {
    try {
      const response = await fetch(`/api/users/${id}/activate`, { method: "POST" })
      if (response.ok) {
        setUsers(users.map(u => u.id === id ? { ...u, is_active: true } : u))
        toast.success("User activated")
        router.refresh()
      } else {
        const data = await response.json()
        toast.error(data.error || "Failed to activate user")
      }
    } catch (error) {
      toast.error("Error activating user")
    }
  }

  return (
    <div className="space-y-6">
      {/* Roles & Permissions Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {roles.map((role) => (
          <Card key={role.id}>
            <CardHeader className="flex flex-row items-center gap-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">{role.name}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {users.filter((u) => u.role.toString() === role.id.toString()).length} user(s)
                </p>
              </div>
            </CardHeader>
            <CardContent>
              {role.description && <p className="text-sm text-muted-foreground mb-3">{role.description}</p>}
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground mb-2">Permissions:</p>
                <div className="flex flex-wrap gap-1">
                  {role.permissions.slice(0, 6).map((perm) => (
                    <Badge key={perm.id} variant="outline" className="text-xs">
                      {perm.action} {perm.resource}
                    </Badge>
                  ))}
                  {role.permissions.length > 6 && (
                    <Badge variant="outline" className="text-xs">
                      +{role.permissions.length - 6} more
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5" />
            <CardTitle>All Users</CardTitle>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-64"
              />
            </div>
            <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
              <Button size="sm" onClick={() => setIsAddUserOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add User
              </Button>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New User</DialogTitle>
                </DialogHeader>
                <form
                  className="space-y-4"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const formData = new FormData(e.currentTarget)
                    try {
                      const response = await fetch("/api/users", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          firstName: formData.get("firstName"),
                          lastName: formData.get("lastName"),
                          username: formData.get("username"),
                          email: formData.get("email"),
                          password: formData.get("password"),
                          role: formData.get("role"),
                        }),
                      })
                      if (response.ok) {
                        toast.success("User created successfully")
                        setIsAddUserOpen(false)
                        router.refresh()
                      } else {
                        const data = await response.json()
                        toast.error(data.error || "Failed to create user")
                      }
                    } catch (error) {
                      toast.error("Error creating user")
                    }
                  }}
                >
                  <div className="grid grid-cols-2 gap-2" >
                    <div className="space-y-2">
                      <Label htmlFor="lirstName">First Name</Label>
                      <Input id="firstName" name="firstName" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input id="lastName" name="lastName" required />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <Input id="username" name="username" required />
                    </div>
                    <div className="space-y-2 col-span-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" name="email" type="email" required />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-2 col-span-2">
                      <Label htmlFor="password">Password</Label>
                      <Input id="password" name="password" type="password" required minLength={6} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">Role</Label>
                      <Select name="role" required>
                        <SelectTrigger>
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          {roles.map((role) => (
                             <SelectItem key={role.id} value={role.value}>
                               {role.name}
                             </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    Create User
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{user.role_name}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.is_active ? "default" : "secondary"}>
                      {user.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(user.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        onClick={() => handleEditUser(user)}
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {user.is_active ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => {
                            setDeleteId(user.id)
                            setDeleteDialogOpen(true)
                          }}
                          title="Deactivate"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-green-600 hover:text-green-700 hover:bg-green-50"
                          onClick={() => handleActivateUser(user.id)}
                          title="Activate"
                        >
                          <span className="text-xs font-bold">ACTIVER</span>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          {editingUser && (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault()
                const formData = new FormData(e.currentTarget)
                try {
                  const response = await fetch(`/api/users/${editingUser.id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      name: formData.get("name"),
                      username: formData.get("username"),
                      email: formData.get("email"),
                      role: formData.get("role"),
                    }),
                  })
                  if (response.ok) {
                    toast.success("User updated successfully")
                    setIsEditUserOpen(false)
                    setEditingUser(null)
                    router.refresh()
                  } else {
                    const data = await response.json()
                    toast.error(data.error || "Failed to update user")
                  }
                } catch (error) {
                  toast.error("Error updating user")
                }
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input id="edit-name" name="name" defaultValue={editingUser.name} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-username">Username</Label>
                <Input id="edit-username" name="username" defaultValue={editingUser.username} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input id="edit-email" name="email" type="email" defaultValue={editingUser.email} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-role">Role</Label>
                 <Select name="role" defaultValue={editingUser.role} required>
                   <SelectTrigger>
                     <SelectValue placeholder="Select role" />
                   </SelectTrigger>
                   <SelectContent>
                     {roles.map((role) => (
                       <SelectItem key={role.id} value={role.value}>
                         {role.name}
                       </SelectItem>
                     ))}
                   </SelectContent>
                 </Select>
              </div>
              <Button type="submit" className="w-full">
                Update User
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeactivateUser}
        title="Deactivate User"
        description="Are you sure you want to deactivate this user? They will be unable to log in until reactivated."
      />
    </div>
  )
}
