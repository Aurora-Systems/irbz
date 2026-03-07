'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Search, Flag, ClipboardList } from 'lucide-react'
import { VISIT_TYPE_LABELS, type VisitType } from '@/lib/types'
import { format } from 'date-fns'

interface VisitRow {
  id: string
  visit_date: string
  visit_type: VisitType
  notes: string | null
  is_flagged: boolean
  flag_resolved: boolean
  flag_reason: string | null
  clients: { company_name: string } | null
  profiles: { full_name: string } | null
  visit_outcomes: { label: string } | null
}

interface Props {
  visits: VisitRow[]
  outcomes: { id: string; label: string }[]
  isAdmin: boolean
}

export function VisitsList({ visits, outcomes, isAdmin }: Props) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')

  const getClientName = (v: VisitRow) => {
    if (!v.clients) return null
    if (Array.isArray(v.clients)) return v.clients[0]?.company_name
    return (v.clients as { company_name: string }).company_name
  }

  const getOutcomeLabel = (v: VisitRow) => {
    if (!v.visit_outcomes) return null
    if (Array.isArray(v.visit_outcomes)) return v.visit_outcomes[0]?.label
    return (v.visit_outcomes as { label: string }).label
  }

  const filtered = visits.filter(v => {
    const s = search.toLowerCase()
    const clientName = getClientName(v)
    const matchesSearch = !s ||
      clientName?.toLowerCase().includes(s) ||
      v.profiles?.full_name?.toLowerCase().includes(s) ||
      v.notes?.toLowerCase().includes(s)
    const matchesType = typeFilter === 'all' || v.visit_type === typeFilter
    return matchesSearch && matchesType
  })

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Visits</h1>
          <p className="text-sm text-muted-foreground">{visits.length} total visit logs</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/visits/new">
            <Plus className="mr-2 h-4 w-4" />
            Log Visit
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by client, consultant or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.entries(VISIT_TYPE_LABELS).map(([key, label]) => (
              <SelectItem key={key} value={key}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead>
              <TableHead className="hidden sm:table-cell">Consultant</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="hidden md:table-cell">Outcome</TableHead>
              <TableHead className="hidden lg:table-cell">Date</TableHead>
              <TableHead className="text-center">Flag</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <ClipboardList className="h-10 w-10 opacity-20" />
                    <p className="text-sm">No visits found</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map(visit => (
                <TableRow
                  key={visit.id}
                  className={`cursor-pointer hover:bg-muted/50 ${visit.is_flagged && !visit.flag_resolved ? 'border-l-4 border-l-destructive' : ''}`}
                  onClick={() => window.location.href = `/dashboard/visits/${visit.id}`}
                >
                  <TableCell className="font-medium text-foreground">
                    {getClientName(visit) || <span className="text-muted-foreground opacity-50">Unknown</span>}
                    <p className="text-xs text-muted-foreground font-normal sm:hidden">
                      {visit.profiles?.full_name}
                    </p>
                    <p className="text-xs text-muted-foreground font-normal lg:hidden">
                      {format(new Date(visit.visit_date), 'MMM d, yyyy')}
                    </p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {visit.profiles?.full_name || <span className="opacity-40">—</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-xs">
                      {VISIT_TYPE_LABELS[visit.visit_type]}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                    {getOutcomeLabel(visit) || <span className="opacity-40">—</span>}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                    {format(new Date(visit.visit_date), 'MMM d, yyyy h:mm a')}
                  </TableCell>
                  <TableCell className="text-center">
                    {visit.is_flagged && !visit.flag_resolved ? (
                      <Flag className="h-4 w-4 text-destructive mx-auto" />
                    ) : (
                      <span className="text-muted-foreground opacity-20 text-xs">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
