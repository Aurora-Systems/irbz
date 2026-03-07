'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { Plus, Users, Loader2, Copy } from 'lucide-react'
import { inviteUserAction, toggleUserActiveAction, adminResetPasswordAction } from '@/app/dashboard/users/actions'
import { toast } from 'sonner'
import { format } from 'date-fns'
import type { Profile } from '@/lib/types'
import { Key } from 'lucide-react'

interface Props {
  users: Profile[]
}

export function UserManagement({ users }: Props) {
  const [showInvite, setShowInvite] = useState(false)
  const [showReset, setShowReset] = useState(false)
  const [resetUserId, setResetUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [togglingUserId, setTogglingUserId] = useState<string | null>(null)
  const [tempPassword, setTempPassword] = useState<string | null>(null)
  const router = useRouter()

  async function handleInvite(formData: FormData) {
    setLoading(true)
    const result = await inviteUserAction(formData)
    if (result.error) {
      toast.error(result.error)
    } else {
      setTempPassword(result.tempPassword || null)
      toast.success('User created successfully')
      router.refresh()
    }
    setLoading(false)
  }

  async function handleToggle(userId: string, isActive: boolean) {
    setTogglingUserId(userId)
    const result = await toggleUserActiveAction(userId, isActive)
    if (result.error) {
      toast.error(result.error)
      setTogglingUserId(null)
    } else {
      toast.success(isActive ? 'User activated' : 'User deactivated')
      router.refresh()
      setTogglingUserId(null)
    }
  }

  async function handleResetPassword(formData: FormData) {
    if (!resetUserId) return
    setLoading(true)
    const result = await adminResetPasswordAction(resetUserId, formData)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Password reset successfully')
      setShowReset(false)
      setResetUserId(null)
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-sm text-muted-foreground">{users.length} users</p>
        </div>
        <Button onClick={() => { setShowInvite(true); setTempPassword(null) }}>
          <Plus className="mr-2 h-4 w-4" />
          Add User
        </Button>
      </div>

      {users.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground/30" />
            <p className="mt-3 text-sm text-muted-foreground">No users yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {users.map(u => (
            <Card key={u.id}>
              <CardContent className="flex items-center gap-4 py-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 shrink-0">
                  <span className="text-sm font-bold text-primary">
                    {u.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-foreground truncate">{u.full_name}</p>
                    <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className="shrink-0 text-xs capitalize">
                      {u.role}
                    </Badge>
                    {!u.is_active && <Badge variant="destructive" className="shrink-0 text-xs">Inactive</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{u.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-xs text-muted-foreground hidden sm:block">
                    Joined {format(new Date(u.created_at), 'MMM d, yyyy')}
                  </p>
                  <Button 
                    size="icon" 
                    variant="ghost" 
                    title="Reset Password"
                    onClick={() => { setResetUserId(u.id); setShowReset(true) }}
                  >
                    <Key className="h-4 w-4 text-muted-foreground" />
                  </Button>
                  <Switch
                    checked={u.is_active}
                    onCheckedChange={(checked) => handleToggle(u.id, checked)}
                    disabled={togglingUserId === u.id}
                    aria-label={`Toggle ${u.full_name} active status`}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Invite Dialog */}
      <Dialog open={showInvite} onOpenChange={setShowInvite}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tempPassword ? 'User Created' : 'Add New User'}</DialogTitle>
          </DialogHeader>
          {tempPassword ? (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted-foreground">
                User account has been created. Share this temporary password with the user. They should change it upon first login.
              </p>
              <div className="flex items-center gap-2 rounded-md bg-muted p-3">
                <code className="flex-1 text-sm font-mono text-foreground">{tempPassword}</code>
                <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(tempPassword); toast.success('Copied!') }}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <Button onClick={() => setShowInvite(false)}>Done</Button>
            </div>
          ) : (
            <form action={handleInvite} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="full_name">Full Name *</Label>
                <Input id="full_name" name="full_name" required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Work Email *</Label>
                <Input id="email" name="email" type="email" required placeholder="user@irbz.co.zw" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" name="phone" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="role">Role *</Label>
                  <Select name="role" defaultValue="consultant">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="consultant">Consultant</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowInvite(false)}>Cancel</Button>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create User
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={showReset} onOpenChange={setShowReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset User Password</DialogTitle>
          </DialogHeader>
          <form action={handleResetPassword} className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Enter a new password for <strong>{users.find(u => u.id === resetUserId)?.full_name}</strong>.
            </p>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new_password">New Password</Label>
              <Input id="new_password" name="password" type="password" required />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowReset(false)}>Cancel</Button>
              <Button type="submit" disabled={loading} variant="destructive">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Reset Password
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
