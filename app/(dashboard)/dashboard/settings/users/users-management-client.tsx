"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Users, Shield, Plus, Pencil, Search, UserCheck, UserX } from "lucide-react"
import { formatDate } from "@/lib/date-utils"
import { toast } from "sonner"
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog"
import { StatusBadge } from "@/components/ui/status-badge"
import { MIN_PASSWORD_LENGTH, USER_ROLE_LABELS, isUserRole, type UserRole, type UserRoleOption } from "@/lib/user-roles"

export interface UserRow {
  id: string
  firstName: string
  lastName: string
  name: string
  username: string
  email: string
  role: string
  isActive: boolean
  createdAt: string
}

interface Props {
  users: UserRow[]
  roles: UserRoleOption[]
  currentUserId: string
  canManage: boolean
}

interface AddFormState {
  firstName: string
  lastName: string
  username: string
  email: string
  password: string
  role: UserRole
}

interface EditFormState {
  firstName: string
  lastName: string
  username: string
  email: string
  role: UserRole
}

const EMPTY_ADD_FORM: AddFormState = {
  firstName: "",
  lastName: "",
  username: "",
  email: "",
  password: "",
  role: "SALES",
}

/** Reads the `{ error }` envelope the API returns and falls back to a generic message. */
async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json()
    if (data && typeof data.error === "string" && data.error) return data.error
  } catch {
    // A non JSON body (a proxy error page, say) is not worth reporting raw.
  }
  return fallback
}

export function UsersManagementClient({ users: initialUsers, roles, currentUserId, canManage }: Props) {
  const router = useRouter()
  const [users, setUsers] = useState<UserRow[]>(initialUsers)
  const [syncedUsers, setSyncedUsers] = useState<UserRow[]>(initialUsers)
  const [searchQuery, setSearchQuery] = useState("")
  const [isAddUserOpen, setIsAddUserOpen] = useState(false)
  const [isEditUserOpen, setIsEditUserOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserRow | null>(null)
  const [addForm, setAddForm] = useState<AddFormState>(EMPTY_ADD_FORM)
  const [editForm, setEditForm] = useState<EditFormState>({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    role: "SALES",
  })
  const [saving, setSaving] = useState(false)
  const [deactivateTarget, setDeactivateTarget] = useState<UserRow | null>(null)

  // The page re-queries after every write; pick the fresh rows up. Adjusted
  // during render rather than in an effect, so the table never flashes the
  // stale list between the refresh and the re-render.
  if (initialUsers !== syncedUsers) {
    setSyncedUsers(initialUsers)
    setUsers(initialUsers)
  }

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.username.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const currentUser = users.find((user) => user.id === currentUserId) ?? null

  function openEditDialog(user: UserRow) {
    setEditingUser(user)
    setEditForm({
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      email: user.email,
      role: isUserRole(user.role) ? user.role : "SALES",
    })
    setIsEditUserOpen(true)
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: addForm.firstName.trim(),
          lastName: addForm.lastName.trim(),
          username: addForm.username.trim(),
          email: addForm.email.trim(),
          password: addForm.password,
          role: addForm.role,
        }),
      })

      if (!response.ok) {
        toast.error(await readError(response, "Erreur lors de la création de l'utilisateur"))
        return
      }

      toast.success("Utilisateur créé")
      setAddForm(EMPTY_ADD_FORM)
      setIsAddUserOpen(false)
      router.refresh()
    } catch {
      toast.error("Erreur lors de la création de l'utilisateur")
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingUser) return

    setSaving(true)
    try {
      const response = await fetch(`/api/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: editForm.firstName.trim(),
          lastName: editForm.lastName.trim(),
          username: editForm.username.trim(),
          email: editForm.email.trim(),
          role: editForm.role,
        }),
      })

      if (!response.ok) {
        toast.error(await readError(response, "Erreur lors de la mise à jour de l'utilisateur"))
        return
      }

      toast.success("Utilisateur mis à jour")
      setIsEditUserOpen(false)
      setEditingUser(null)
      router.refresh()
    } catch {
      toast.error("Erreur lors de la mise à jour de l'utilisateur")
    } finally {
      setSaving(false)
    }
  }

  async function handleSetActive(user: UserRow, active: boolean) {
    const action = active ? "activate" : "deactivate"
    try {
      const response = await fetch(`/api/users/${user.id}/${action}`, { method: "POST" })
      if (!response.ok) {
        toast.error(await readError(response, active ? "Erreur lors de l'activation" : "Erreur lors de la désactivation"))
        return
      }

      setUsers((rows) => rows.map((row) => (row.id === user.id ? { ...row, isActive: active } : row)))
      toast.success(active ? "Utilisateur activé" : "Utilisateur désactivé")
      router.refresh()
    } catch {
      toast.error(active ? "Erreur lors de l'activation" : "Erreur lors de la désactivation")
    }
  }

  async function handleDeactivate() {
    if (!deactivateTarget) return
    const target = deactivateTarget
    setDeactivateTarget(null)
    await handleSetActive(target, false)
  }

  return (
    <div className="space-y-6">
      {canManage ? (
        <>
          {/* Roles overview */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {roles.map((role) => (
              <Card key={role.value}>
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Shield className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{role.label}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {users.filter((user) => user.role === role.value).length} utilisateur(s)
                    </p>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>

          {/* Users table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5" />
                <CardTitle>Tous les utilisateurs</CardTitle>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher un utilisateur..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 w-64"
                  />
                </div>
                <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
                  <Button size="sm" onClick={() => setIsAddUserOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Nouvel utilisateur
                  </Button>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Nouvel utilisateur</DialogTitle>
                    </DialogHeader>
                    <form className="space-y-4" onSubmit={handleCreateUser}>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                          <Label htmlFor="add-firstName">Prénom</Label>
                          <Input
                            id="add-firstName"
                            value={addForm.firstName}
                            onChange={(e) => setAddForm({ ...addForm, firstName: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="add-lastName">Nom</Label>
                          <Input
                            id="add-lastName"
                            value={addForm.lastName}
                            onChange={(e) => setAddForm({ ...addForm, lastName: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-2">
                          <Label htmlFor="add-username">Identifiant</Label>
                          <Input
                            id="add-username"
                            value={addForm.username}
                            onChange={(e) => setAddForm({ ...addForm, username: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-2 col-span-2">
                          <Label htmlFor="add-email">Email</Label>
                          <Input
                            id="add-email"
                            type="email"
                            value={addForm.email}
                            onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-2 col-span-2">
                          <Label htmlFor="add-password">Mot de passe</Label>
                          <Input
                            id="add-password"
                            type="password"
                            value={addForm.password}
                            onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                            required
                            minLength={MIN_PASSWORD_LENGTH}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="add-role">Rôle</Label>
                          <Select
                            value={addForm.role}
                            onValueChange={(value) => {
                              if (isUserRole(value)) setAddForm({ ...addForm, role: value })
                            }}
                          >
                            <SelectTrigger id="add-role">
                              <SelectValue placeholder="Sélectionner un rôle" />
                            </SelectTrigger>
                            <SelectContent>
                              {roles.map((role) => (
                                <SelectItem key={role.value} value={role.value}>
                                  {role.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button type="submit" className="w-full" disabled={saving}>
                        {saving ? "Création..." : "Créer l'utilisateur"}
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
                    <TableHead>Nom</TableHead>
                    <TableHead>Identifiant</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Créé le</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.name}
                        {user.id === currentUserId && (
                          <span className="ml-2 text-xs text-muted-foreground">(vous)</span>
                        )}
                      </TableCell>
                      <TableCell>{user.username}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <StatusBadge tone={user.role === "ADMIN" ? "purple" : "blue"}>
                          {isUserRole(user.role) ? USER_ROLE_LABELS[user.role] : user.role}
                        </StatusBadge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge tone={user.isActive ? "green" : "gray"}>
                          {user.isActive ? "Actif" : "Inactif"}
                        </StatusBadge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(user.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
                            onClick={() => openEditDialog(user)}
                            title="Modifier"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {user.isActive ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
                              onClick={() => setDeactivateTarget(user)}
                              disabled={user.id === currentUserId}
                              title={
                                user.id === currentUserId
                                  ? "Vous ne pouvez pas désactiver votre propre compte"
                                  : "Désactiver"
                              }
                            >
                              <UserX className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-500/15"
                              onClick={() => handleSetActive(user, true)}
                              title="Activer"
                            >
                              <UserCheck className="h-4 w-4" />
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
        </>
      ) : (
        /* Non admins land here from the "Profil" shortcut: their own account only. */
        <Card>
          <CardHeader>
            <CardTitle>Mon profil</CardTitle>
          </CardHeader>
          <CardContent>
            {currentUser ? (
              <div className="space-y-4">
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm text-muted-foreground">Nom</dt>
                    <dd className="text-sm font-medium">{currentUser.name}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">Identifiant</dt>
                    <dd className="text-sm font-medium">{currentUser.username}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">Email</dt>
                    <dd className="text-sm font-medium">{currentUser.email}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">Rôle</dt>
                    <dd className="text-sm font-medium">
                      {isUserRole(currentUser.role) ? USER_ROLE_LABELS[currentUser.role] : currentUser.role}
                    </dd>
                  </div>
                </dl>
                <Button size="sm" onClick={() => openEditDialog(currentUser)}>
                  <Pencil className="h-4 w-4 mr-2" />
                  Modifier mon profil
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Votre profil est introuvable.</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Edit dialog, shared by the admin table and the self-service profile */}
      <Dialog
        open={isEditUserOpen}
        onOpenChange={(open) => {
          setIsEditUserOpen(open)
          if (!open) setEditingUser(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingUser?.id === currentUserId ? "Modifier mon profil" : "Modifier l'utilisateur"}
            </DialogTitle>
          </DialogHeader>
          {editingUser && (
            <form className="space-y-4" onSubmit={handleSaveUser}>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label htmlFor="edit-firstName">Prénom</Label>
                  <Input
                    id="edit-firstName"
                    value={editForm.firstName}
                    onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-lastName">Nom</Label>
                  <Input
                    id="edit-lastName"
                    value={editForm.lastName}
                    onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-username">Identifiant</Label>
                <Input
                  id="edit-username"
                  value={editForm.username}
                  onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  required
                />
              </div>
              {canManage && (
                <div className="space-y-2">
                  <Label htmlFor="edit-role">Rôle</Label>
                  <Select
                    value={editForm.role}
                    onValueChange={(value) => {
                      if (isUserRole(value)) setEditForm({ ...editForm, role: value })
                    }}
                  >
                    <SelectTrigger id="edit-role">
                      <SelectValue placeholder="Sélectionner un rôle" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role.value} value={role.value}>
                          {role.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null)
        }}
        onConfirm={handleDeactivate}
        title="Désactiver l'utilisateur"
        description={
          deactivateTarget
            ? `Le compte de ${deactivateTarget.name} sera désactivé. Il ne pourra plus se connecter mais ses documents sont conservés.`
            : ""
        }
        confirmText="Désactiver"
        cancelText="Annuler"
      />
    </div>
  )
}
