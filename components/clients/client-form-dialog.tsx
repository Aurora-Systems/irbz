'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Loader2, AlertTriangle, ExternalLink } from 'lucide-react'
import { createClientAction, updateClientAction } from '@/app/dashboard/clients/actions'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface DuplicateEntry {
  id: string
  company_name: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  isAdmin?: boolean
  client?: {
    id: string
    company_name: string
    contact_person: string | null
    phone: string | null
    email: string | null
    address: string | null
    industry: string | null
    notes: string | null
  }
}

export function ClientFormDialog({ open, onOpenChange, isAdmin, client }: Props) {
  const [loading, setLoading] = useState(false)
  const [duplicates, setDuplicates] = useState<DuplicateEntry[] | null>(null)
  const [isExactMatch, setIsExactMatch] = useState(false)
  const [pendingFormData, setPendingFormData] = useState<FormData | null>(null)
  const router = useRouter()
  const isEdit = !!client

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setDuplicates(null)

    const result = isEdit
      ? await updateClientAction(client!.id, formData)
      : await createClientAction(formData)

    if ('duplicates' in result && result.duplicates) {
      // Server detected similar names — warn the user
      setDuplicates(result.duplicates as DuplicateEntry[])
      setIsExactMatch(!!(result as any).exactMatch)
      setPendingFormData(formData)
      setLoading(false)
      return
    }

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success(isEdit ? 'Client updated' : 'Client created successfully')
      onOpenChange(false)
      router.refresh()
    }
    setLoading(false)
  }

  async function handleForceSubmit() {
    if (!pendingFormData) return
    setLoading(true)
    setDuplicates(null)
    // Append force flag so server skips duplicate check
    pendingFormData.set('force', 'true')
    const result = await createClientAction(pendingFormData)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Client created successfully')
      onOpenChange(false)
      router.refresh()
    }
    setLoading(false)
  }

  function handleClose() {
    setDuplicates(null)
    setPendingFormData(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Client' : 'Add New Client'}</DialogTitle>
        </DialogHeader>

        {/* Duplicate Warning */}
        {duplicates && duplicates.length > 0 && (
          <Alert variant="destructive" className="border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4 !text-amber-500" />
            <AlertTitle className="text-amber-700 dark:text-amber-400">
              {isExactMatch ? 'Exact match found' : 'Similar clients already exist'}
            </AlertTitle>
            <AlertDescription className="mt-2 space-y-2">
              <p className="text-sm">
                {isExactMatch
                  ? 'A client with this exact name already exists. Are you sure you want to add another entry?'
                  : 'The following existing clients have similar names. Please check if the client already exists before adding:'}
              </p>
              <ul className="mt-1 space-y-1">
                {duplicates.map(d => (
                  <li key={d.id} className="flex items-center gap-1 text-sm font-medium">
                    <Link
                      href={`/dashboard/clients/${d.id}`}
                      target="_blank"
                      className="flex items-center gap-1 underline underline-offset-2 hover:opacity-80"
                      onClick={handleClose}
                    >
                      {d.company_name}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-amber-500 text-amber-700 hover:bg-amber-500/10 dark:text-amber-400"
                  onClick={() => { setDuplicates(null); setPendingFormData(null) }}
                  disabled={loading}
                >
                  Go Back & Review
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={handleForceSubmit}
                  disabled={loading}
                >
                  {loading && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                  Add Anyway
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <form action={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="company_name">Company Name *</Label>
            <Input id="company_name" name="company_name" defaultValue={client?.company_name ?? ''} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="contact_person">Contact Person</Label>
              <Input id="contact_person" name="contact_person" defaultValue={client?.contact_person ?? ''} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={client?.phone ?? ''} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={client?.email ?? ''} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="industry">Industry</Label>
              <Input id="industry" name="industry" defaultValue={client?.industry ?? ''} />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" name="address" defaultValue={client?.address ?? ''} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" defaultValue={client?.notes ?? ''} rows={3} />
          </div>

          {/* Hide submit row when showing duplicate warning (user uses the warning's buttons) */}
          {!duplicates && (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEdit ? 'Save Changes' : 'Create Client'}
              </Button>
            </div>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
