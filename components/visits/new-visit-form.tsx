'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { VISIT_TYPE_LABELS } from '@/lib/types'
import { createVisitAction } from '@/app/dashboard/visits/actions'
import { toast } from 'sonner'

interface Props {
  clients: { id: string; company_name: string }[]
  outcomes: { id: string; label: string }[]
  preselectedClientId: string | null
}

export function NewVisitForm({ clients, outcomes, preselectedClientId }: Props) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    const result = await createVisitAction(formData)
    if (result.error) {
      toast.error(result.error)
      setLoading(false)
    } else {
      if (result.clashWarning) {
        toast.warning(result.clashWarning)
      } else {
        toast.success('Visit logged successfully')
      }
      router.push('/dashboard/visits')
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/visits"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <h1 className="text-2xl font-bold text-foreground">Log New Visit</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Visit Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="client_id">Client *</Label>
              <Select name="client_id" defaultValue={preselectedClientId || undefined} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.company_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="visit_date">Visit Date & Time *</Label>
                <Input type="datetime-local" id="visit_date" name="visit_date" required defaultValue={new Date().toISOString().slice(0, 16)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="visit_type">Visit Type *</Label>
                <Select name="visit_type" defaultValue="in_person" required>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(VISIT_TYPE_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="outcome_id">Outcome</Label>
              <Select name="outcome_id">
                <SelectTrigger>
                  <SelectValue placeholder="Select outcome (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {outcomes.map(o => (
                    <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={5} placeholder="What was discussed? What are the next steps?" />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Log Visit
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
