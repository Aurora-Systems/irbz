'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { ArrowLeft, Pencil, Trash2, UserPlus, UserMinus, Clock, Flag, Loader2 } from 'lucide-react'
import { CLIENT_STATUS_LABELS, CLIENT_STATUS_COLORS, VISIT_TYPE_LABELS, type ClientStatus, type Client, type VisitType } from '@/lib/types'
import { updateClientStatusAction, assignMultipleConsultantsAction, unassignConsultantAction, deleteClientAction } from '@/app/dashboard/clients/actions'
import { ClientFormDialog } from './client-form-dialog'
import { toast } from 'sonner'
import { format } from 'date-fns'

interface Props {
  client: Client
  assignments: { id: string; consultant_id: string; assigned_at: string; is_active: boolean; profiles: { full_name: string; email: string } | null }[]
  visits: { id: string; visit_date: string; visit_type: VisitType; notes: string | null; is_flagged: boolean; flag_resolved: boolean; profiles: { full_name: string } | null; visit_outcomes: { label: string } | null }[]
  statusHistory: { id: string; previous_status: string | null; new_status: string; changed_at: string; note: string | null; profiles: { full_name: string } | null }[]
  consultants: { id: string; full_name: string }[]
  isAdmin: boolean
  currentUserId: string
}

export function ClientDetail({ client, assignments, visits, statusHistory, consultants, isAdmin, currentUserId }: Props) {
  const [showEdit, setShowEdit] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [statusLoading, setStatusLoading] = useState(false)
  const [assigningLoading, setAssigningLoading] = useState(false)
  const [unassigningId, setUnassigningId] = useState<string | null>(null)
  const [selectedConsultants, setSelectedConsultants] = useState<string[]>([])
  const router = useRouter()

  async function handleDelete() {
    setDeleting(true)
    const result = await deleteClientAction(client.id)
    if (result.error) {
      toast.error(result.error)
      setDeleting(false)
    } else {
      toast.success('Client deleted')
      router.push('/dashboard/clients')
    }
  }

  async function handleStatusChange(newStatus: string) {
    setStatusLoading(true)
    const result = await updateClientStatusAction(client.id, newStatus)
    if (result.error) {
      toast.error(result.error)
      setStatusLoading(false)
    } else {
      toast.success('Status updated')
      router.refresh()
      setStatusLoading(false)
    }
  }

  async function handleAssign() {
    if (!selectedConsultants.length) return
    setAssigningLoading(true)
    const result = await assignMultipleConsultantsAction(client.id, selectedConsultants)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success(`${selectedConsultants.length} consultant(s) assigned`)
      setSelectedConsultants([])
      router.refresh()
    }
    setAssigningLoading(false)
  }

  function toggleConsultant(id: string) {
    setSelectedConsultants(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    )
  }

  async function handleUnassign(assignmentId: string) {
    setUnassigningId(assignmentId)
    const result = await unassignConsultantAction(assignmentId, client.id)
    if (result.error) {
      toast.error(result.error)
      setUnassigningId(null)
    } else {
      toast.success('Consultant unassigned')
      router.refresh()
      setUnassigningId(null)
    }
  }

  const assignedIds = assignments.map(a => a.consultant_id)
  const isAssigned = assignedIds.includes(currentUserId)
  const canModify = isAdmin || isAssigned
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
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setShowEdit(true)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="icon" disabled={deleting}>
                  <Trash2 className="h-4 w-4 text-white" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete &ldquo;{client.company_name}&rdquo;?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete the client and all associated assignments, status history, and notifications. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-white hover:bg-destructive/90"
                    disabled={deleting}
                  >
                    {deleting ? 'Deleting…' : 'Yes, delete client'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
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
            <CardContent className="flex flex-col gap-2">
              <Select value={client.status} onValueChange={handleStatusChange} disabled={statusLoading || !canModify}>
                <SelectTrigger>
                  {statusLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <SelectValue />}
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CLIENT_STATUS_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!canModify && (
                <p className="text-[10px] text-destructive font-medium">
                  You need to be assigned to this client to update status
                </p>
              )}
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
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleUnassign(a.id)}
                      disabled={unassigningId === a.id}
                    >
                      {unassigningId === a.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      ) : (
                        <UserMinus className="h-4 w-4 text-muted-foreground" />
                      )}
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
                        <label key={c.id} className={`flex items-center gap-2 cursor-pointer rounded px-2 py-1 hover:bg-muted/50 ${assigningLoading ? 'opacity-50 pointer-events-none' : ''}`}>
                          <input
                            type="checkbox"
                            className="accent-primary"
                            checked={selectedConsultants.includes(c.id)}
                            onChange={() => toggleConsultant(c.id)}
                            disabled={assigningLoading}
                          />
                          <span className="text-sm text-foreground">{c.full_name}</span>
                        </label>
                      ))}
                    </div>
                    <Button
                      size="sm"
                      onClick={handleAssign}
                      disabled={!selectedConsultants.length || assigningLoading}
                      className="w-full"
                    >
                      {assigningLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <UserPlus className="mr-2 h-4 w-4" />
                      )}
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
          <div className="flex flex-col items-end gap-1">
            <Button size="sm" asChild={canModify} disabled={!canModify}>
              {canModify ? (
                <Link href={`/dashboard/visits/new?client=${client.id}`}>Log Visit</Link>
              ) : (
                'Log Visit'
              )}
            </Button>
            {!canModify && (
              <p className="text-[10px] text-destructive font-medium">
                You need to be assigned to this client to log a visit
              </p>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead className="hidden sm:table-cell">Consultant</TableHead>
                <TableHead className="hidden md:table-cell">Outcome</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-center">Flag</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visits.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    No visits logged yet
                  </TableCell>
                </TableRow>
              ) : (
                visits.slice(0, 10).map(v => (
                  <TableRow
                    key={v.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => window.location.href = `/dashboard/visits/${v.id}`}
                  >
                    <TableCell className="font-medium text-sm">{VISIT_TYPE_LABELS[v.visit_type]}</TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground text-sm">
                      {v.profiles?.full_name || <span className="opacity-40">—</span>}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm">
                      {v.visit_outcomes ? (
                        <Badge variant="secondary" className="text-xs">{v.visit_outcomes.label}</Badge>
                      ) : <span className="text-muted-foreground opacity-40">—</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(v.visit_date), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-center">
                      {v.is_flagged && !v.flag_resolved ? (
                        <Flag className="h-3.5 w-3.5 text-destructive mx-auto" />
                      ) : <span className="text-muted-foreground opacity-20 text-xs">—</span>}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Status History */}
      {statusHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status History</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Change</TableHead>
                  <TableHead className="hidden sm:table-cell">Changed By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {statusHistory.map(h => (
                  <TableRow key={h.id}>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {format(new Date(h.changed_at), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-sm">
                      {h.previous_status ? (
                        <span className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant="outline" className="text-xs font-normal">
                            {CLIENT_STATUS_LABELS[h.previous_status as ClientStatus] || h.previous_status}
                          </Badge>
                          <span className="text-muted-foreground">→</span>
                          <Badge variant="secondary" className="text-xs">
                            {CLIENT_STATUS_LABELS[h.new_status as ClientStatus] || h.new_status}
                          </Badge>
                        </span>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          {CLIENT_STATUS_LABELS[h.new_status as ClientStatus] || h.new_status}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground text-sm">
                      {h.profiles?.full_name || 'System'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {showEdit && (
        <ClientFormDialog open={showEdit} onOpenChange={setShowEdit} client={client} />
      )}
    </div>
  )
}
