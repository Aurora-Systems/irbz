'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Loader2, Settings } from 'lucide-react'
import { addOutcomeAction, toggleOutcomeAction, changePasswordAction } from '@/app/dashboard/settings/actions'
import { toast } from 'sonner'
import type { VisitOutcome } from '@/lib/types'

interface Props {
  outcomes: VisitOutcome[]
  isAdmin: boolean
}

export function SettingsPanel({ outcomes, isAdmin }: Props) {
  const [showAdd, setShowAdd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [togglingOutcomeId, setTogglingOutcomeId] = useState<string | null>(null)
  const router = useRouter()

  async function handleAdd(formData: FormData) {
    setLoading(true)
    const result = await addOutcomeAction(formData)
    if (result.error) toast.error(result.error)
    else {
      toast.success('Outcome added')
      setShowAdd(false)
      router.refresh()
    }
    setLoading(false)
  }

  async function handleToggle(id: string, isActive: boolean) {
    setTogglingOutcomeId(id)
    const result = await toggleOutcomeAction(id, isActive)
    if (result.error) {
      toast.error(result.error)
      setTogglingOutcomeId(null)
    } else {
      router.refresh()
      setTogglingOutcomeId(null)
    }
  }

  async function handlePasswordChange(formData: FormData) {
    const password = formData.get('password') as string
    const confirm = formData.get('confirm_password') as string

    if (!password || password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }

    if (password !== confirm) {
      toast.error('Passwords do not match')
      return
    }

    setPasswordLoading(true)
    const result = await changePasswordAction(formData)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Password updated successfully')
      // Reset form
      const form = document.getElementById('password-form') as HTMLFormElement
      form?.reset()
    }
    setPasswordLoading(false)
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account and system configuration</p>
      </div>

      {/* Security Section - All Users */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Security</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Change your account password</p>
        </CardHeader>
        <CardContent>
          <form id="password-form" action={handlePasswordChange} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">New Password</Label>
                <Input id="password" name="password" type="password" required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="confirm_password">Confirm New Password</Label>
                <Input id="confirm_password" name="confirm_password" type="password" required />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={passwordLoading}>
                {passwordLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Admin Only Section */}
      {isAdmin && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Visit Outcome Types</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">Configure the outcome options available when logging visits</p>
            </div>
            <Button size="sm" onClick={() => setShowAdd(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add
            </Button>
          </CardHeader>
          <CardContent>
            {outcomes.length === 0 ? (
              <div className="flex flex-col items-center py-8">
                <Settings className="h-10 w-10 text-muted-foreground/30" />
                <p className="mt-2 text-sm text-muted-foreground">No outcomes configured</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {outcomes.map(o => (
                  <div key={o.id} className="flex items-center justify-between rounded-md border p-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-6 text-right">{o.sort_order}</span>
                      <span className={`text-sm font-medium ${o.is_active ? 'text-foreground' : 'text-muted-foreground line-through'}`}>
                        {o.label}
                      </span>
                    </div>
                    <Switch
                      checked={o.is_active}
                      onCheckedChange={(checked) => handleToggle(o.id, checked)}
                      disabled={togglingOutcomeId === o.id}
                      aria-label={`Toggle ${o.label}`}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Outcome Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Outcome Type</DialogTitle>
          </DialogHeader>
          <form action={handleAdd} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="label">Label *</Label>
              <Input id="label" name="label" required placeholder="e.g. Positive - Follow up scheduled" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="sort_order">Sort Order</Label>
              <Input id="sort_order" name="sort_order" type="number" defaultValue="0" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Outcome
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
