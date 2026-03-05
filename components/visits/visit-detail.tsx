'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ArrowLeft, Flag, CheckCircle, Loader2 } from 'lucide-react'
import { VISIT_TYPE_LABELS, type VisitType } from '@/lib/types'
import { flagVisitAction, resolveFlagAction } from '@/app/dashboard/visits/actions'
import { toast } from 'sonner'
import { format } from 'date-fns'

interface Props {
  visit: {
    id: string
    visit_date: string
    visit_type: VisitType
    notes: string | null
    is_flagged: boolean
    flag_reason: string | null
    flag_resolved: boolean
    flag_resolution_note: string | null
    clients: { company_name: string } | null
    profiles: { full_name: string } | null
    visit_outcomes: { label: string } | null
    flag_resolver: { full_name: string } | null
  }
  isAdmin: boolean
}

export function VisitDetail({ visit, isAdmin }: Props) {
  const [showFlagDialog, setShowFlagDialog] = useState(false)
  const [showResolveDialog, setShowResolveDialog] = useState(false)
  const [flagReason, setFlagReason] = useState('')
  const [resolutionNote, setResolutionNote] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleFlag() {
    if (!flagReason.trim()) return
    setLoading(true)
    const result = await flagVisitAction(visit.id, flagReason)
    if (result.error) toast.error(result.error)
    else {
      toast.success('Visit flagged')
      setShowFlagDialog(false)
      router.refresh()
    }
    setLoading(false)
  }

  async function handleResolve() {
    if (!resolutionNote.trim()) return
    setLoading(true)
    const result = await resolveFlagAction(visit.id, resolutionNote)
    if (result.error) toast.error(result.error)
    else {
      toast.success('Flag resolved')
      setShowResolveDialog(false)
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/visits"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">{visit.clients?.company_name}</h1>
          <p className="text-sm text-muted-foreground">
            {VISIT_TYPE_LABELS[visit.visit_type]} by {visit.profiles?.full_name}
          </p>
        </div>
        <div className="flex gap-2">
          {!visit.is_flagged && (
            <Button variant="outline" size="sm" onClick={() => setShowFlagDialog(true)}>
              <Flag className="mr-2 h-4 w-4" />
              Flag
            </Button>
          )}
          {visit.is_flagged && !visit.flag_resolved && isAdmin && (
            <Button variant="outline" size="sm" onClick={() => setShowResolveDialog(true)}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Resolve
            </Button>
          )}
        </div>
      </div>

      {visit.is_flagged && (
        <Card className={visit.flag_resolved ? 'border-l-4 border-l-success' : 'border-l-4 border-l-destructive'}>
          <CardContent className="py-3">
            <div className="flex items-start gap-2">
              <Flag className={`h-4 w-4 mt-0.5 ${visit.flag_resolved ? 'text-success' : 'text-destructive'}`} />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {visit.flag_resolved ? 'Flag Resolved' : 'Flagged'}
                </p>
                <p className="text-sm text-muted-foreground">{visit.flag_reason}</p>
                {visit.flag_resolved && visit.flag_resolution_note && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Resolution: {visit.flag_resolution_note}
                    {visit.flag_resolver && ` (by ${visit.flag_resolver.full_name})`}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Visit Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">Date & Time</p>
            <p className="text-sm font-medium text-foreground">{format(new Date(visit.visit_date), 'MMMM d, yyyy h:mm a')}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Visit Type</p>
            <p className="text-sm font-medium text-foreground">{VISIT_TYPE_LABELS[visit.visit_type]}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Consultant</p>
            <p className="text-sm font-medium text-foreground">{visit.profiles?.full_name || '-'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Outcome</p>
            {visit.visit_outcomes ? (
              <Badge variant="secondary" className="mt-1">{visit.visit_outcomes.label}</Badge>
            ) : (
              <p className="text-sm text-muted-foreground">Not set</p>
            )}
          </div>
          {visit.notes && (
            <div className="sm:col-span-2">
              <p className="text-xs text-muted-foreground">Notes</p>
              <p className="text-sm text-foreground whitespace-pre-wrap mt-1">{visit.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Flag Dialog */}
      <Dialog open={showFlagDialog} onOpenChange={setShowFlagDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Flag This Visit</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>Reason *</Label>
              <Textarea value={flagReason} onChange={(e) => setFlagReason(e.target.value)} placeholder="Explain why this visit needs attention..." rows={3} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowFlagDialog(false)}>Cancel</Button>
              <Button onClick={handleFlag} disabled={loading || !flagReason.trim()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Flag Visit
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Resolve Dialog */}
      <Dialog open={showResolveDialog} onOpenChange={setShowResolveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolve Flag</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>Resolution Note *</Label>
              <Textarea value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)} placeholder="How was this resolved?" rows={3} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowResolveDialog(false)}>Cancel</Button>
              <Button onClick={handleResolve} disabled={loading || !resolutionNote.trim()}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Resolve
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
