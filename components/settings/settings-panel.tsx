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
import { addOutcomeAction, toggleOutcomeAction } from '@/app/dashboard/settings/actions'
import { toast } from 'sonner'
import type { VisitOutcome } from '@/lib/types'

interface Props {
  outcomes: VisitOutcome[]
}

export function SettingsPanel({ outcomes }: Props) {
  const [showAdd, setShowAdd] = useState(false)
  const [loading, setLoading] = useState(false)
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
    const result = await toggleOutcomeAction(id, isActive)
    if (result.error) toast.error(result.error)
    else router.refresh()
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage system configuration</p>
      </div>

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
                    aria-label={`Toggle ${o.label}`}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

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
