'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, Pencil, UserPlus, UserMinus, Clock, Flag } from 'lucide-react'
import { CLIENT_STATUS_LABELS, CLIENT_STATUS_COLORS, VISIT_TYPE_LABELS, type ClientStatus, type Client, type VisitType } from '@/lib/types'
import { updateClientStatusAction, assignMultipleConsultantsAction, unassignConsultantAction } from '@/app/dashboard/clients/actions'
import { ClientFormDialog } from './client-form-dialog'
import { toast } from 'sonner'
import { format } from 'date-fns'

interface Props {
  client: Client
  assignments: { id: string; consultant_id: string; assigned_at: string; is_active: boolean; profiles: { full_name: string; email: string } | null }[]
  visits: { id: string; visit_date: string; visit_type: VisitType; notes: string | null; is_flagged: boolean; profiles: { full_name: string } | null; visit_outcomes: { label: string } | null }[]
  statusHistory: { id: string; previous_status: string | null; new_status: string; changed_at: string; note: string | null; profiles: { full_name: string } | null }[]
  consultants: { id: string; full_name: string }[]
  isAdmin: boolean
}

export function ClientDetail({ client, assignments, visits, statusHistory, consultants, isAdmin }: Props) {
  const [showEdit, setShowEdit] = useState(false)
  const [selectedConsultants, setSelectedConsultants] = useState<string[]>([])
  const router = useRouter()

  async function handleStatusChange(newStatus: string) {
    const result = await updateClientStatusAction(client.id, newStatus)
    if (result.error) toast.error(result.error)
    else {
      toast.success('Status updated')
      router.refresh()
    }
  }

  async function handleAssign() {
    if (!selectedConsultants.length) return
    const result = await assignMultipleConsultantsAction(client.id, selectedConsultants)
    if (result.error) toast.error(result.error)
    else {
      toast.success(`${selectedConsultants.length} consultant(s) assigned`)
      setSelectedConsultants([])
      router.refresh()
    }
  }

  function toggleConsultant(id: string) {
    setSelectedConsultants(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    )
  }

  async function handleUnassign(assignmentId: string) {
    const result = await unassignConsultantAction(assignmentId, client.id)
    if (result.error) toast.error(result.error)
    else {
      toast.success('Consultant unassigned')
      router.refresh()
    }
  }

  const assignedIds = assignments.map(a => a.consultant_id)
  const availableConsultants = consultants.filter(c => !assignedIds.includes(c.id))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/clients"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">{client.company_name}</h1>
          <Badge className={`mt-1 ${CLIENT_STATUS_COLORS[client.status]}`}>
            {CLIENT_STATUS_LABELS[client.status]}
          </Badge>
        </div>
        {isAdmin && (
          <Button variant="outline" onClick={() => setShowEdit(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Client Info */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Client Information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Contact Person</p>
              <p className="text-sm font-medium text-foreground">{client.contact_person || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Phone</p>
              <p className="text-sm font-medium text-foreground">{client.phone || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="text-sm font-medium text-foreground">{client.email || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Industry</p>
              <p className="text-sm font-medium text-foreground">{client.industry || '-'}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-muted-foreground">Address</p>
              <p className="text-sm font-medium text-foreground">{client.address || '-'}</p>
            </div>
            {client.notes && (
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">Notes</p>
                <p className="text-sm text-foreground whitespace-pre-wrap">{client.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Status & Assignments */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={client.status} onValueChange={handleStatusChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CLIENT_STATUS_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assigned Consultants</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {assignments.length === 0 && (
                <p className="text-sm text-muted-foreground">No consultants assigned</p>
              )}
              {assignments.map(a => (
                <div key={a.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{a.profiles?.full_name}</p>
                    <p className="text-xs text-muted-foreground">Since {format(new Date(a.assigned_at), 'MMM d, yyyy')}</p>
                  </div>
                  {isAdmin && (
                    <Button variant="ghost" size="icon" onClick={() => handleUnassign(a.id)}>
                      <UserMinus className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  )}
                </div>
              ))}
              {isAdmin && availableConsultants.length > 0 && (
                <>
                  <Separator />
                  <div className="flex flex-col gap-2">
                    <p className="text-xs text-muted-foreground">Select consultants to assign:</p>
                    <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
                      {availableConsultants.map(c => (
                        <label key={c.id} className="flex items-center gap-2 cursor-pointer rounded px-2 py-1 hover:bg-muted/50">
                          <input
                            type="checkbox"
                            className="accent-primary"
                            checked={selectedConsultants.includes(c.id)}
                            onChange={() => toggleConsultant(c.id)}
                          />
                          <span className="text-sm text-foreground">{c.full_name}</span>
                        </label>
                      ))}
                    </div>
                    <Button
                      size="sm"
                      onClick={handleAssign}
                      disabled={!selectedConsultants.length}
                      className="w-full"
                    >
                      <UserPlus className="mr-2 h-4 w-4" />
                      Assign {selectedConsultants.length > 0 ? `(${selectedConsultants.length})` : ''}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Visits */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent Visits</CardTitle>
          <Button size="sm" asChild>
            <Link href={`/dashboard/visits/new?client=${client.id}`}>Log Visit</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {visits.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No visits logged yet</p>
          ) : (
            <div className="flex flex-col gap-3">
              {visits.slice(0, 10).map(v => (
                <Link key={v.id} href={`/dashboard/visits/${v.id}`} className="flex items-start gap-3 rounded-md p-2 transition-colors hover:bg-muted/50">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                    <Clock className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">
                        {VISIT_TYPE_LABELS[v.visit_type]}
                      </p>
                      {v.is_flagged && <Flag className="h-3 w-3 text-destructive" />}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {v.profiles?.full_name} - {format(new Date(v.visit_date), 'MMM d, yyyy')}
                    </p>
                    {v.visit_outcomes && (
                      <Badge variant="secondary" className="mt-1 text-xs">{v.visit_outcomes.label}</Badge>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status History */}
      {statusHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2">
              {statusHistory.map(h => (
                <div key={h.id} className="flex items-center gap-3 text-sm">
                  <span className="text-xs text-muted-foreground w-28 shrink-0">{format(new Date(h.changed_at), 'MMM d, yyyy')}</span>
                  <span className="text-foreground">
                    {h.previous_status ? `${CLIENT_STATUS_LABELS[h.previous_status as ClientStatus] || h.previous_status} → ` : ''}
                    {CLIENT_STATUS_LABELS[h.new_status as ClientStatus] || h.new_status}
                  </span>
                  <span className="text-muted-foreground">by {h.profiles?.full_name || 'System'}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {showEdit && (
        <ClientFormDialog open={showEdit} onOpenChange={setShowEdit} client={client} />
      )}
    </div>
  )
}
