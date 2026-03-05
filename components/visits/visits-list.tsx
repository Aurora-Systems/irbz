'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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

export function VisitsList({ visits, isAdmin }: Props) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')

  const filtered = visits.filter(v => {
    const matchesSearch = v.clients?.company_name.toLowerCase().includes(search.toLowerCase()) ||
      v.profiles?.full_name.toLowerCase().includes(search.toLowerCase()) ||
      v.notes?.toLowerCase().includes(search.toLowerCase())
    const matchesType = typeFilter === 'all' || v.visit_type === typeFilter
    return matchesSearch && matchesType
  })

  return (
    <div className="flex flex-col gap-6">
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

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search visits..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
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

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ClipboardList className="h-12 w-12 text-muted-foreground/30" />
            <p className="mt-3 text-sm text-muted-foreground">No visits found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map(visit => (
            <Link key={visit.id} href={`/dashboard/visits/${visit.id}`}>
              <Card className={`transition-colors hover:bg-muted/50 cursor-pointer ${visit.is_flagged && !visit.flag_resolved ? 'border-l-4 border-l-destructive' : ''}`}>
                <CardContent className="flex items-center gap-4 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground truncate">{visit.clients?.company_name || 'Unknown Client'}</p>
                      <Badge variant="secondary" className="shrink-0 text-xs">
                        {VISIT_TYPE_LABELS[visit.visit_type]}
                      </Badge>
                      {visit.is_flagged && !visit.flag_resolved && (
                        <Flag className="h-3.5 w-3.5 text-destructive shrink-0" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {visit.profiles?.full_name} - {format(new Date(visit.visit_date), 'MMM d, yyyy h:mm a')}
                    </p>
                  </div>
                  {visit.visit_outcomes && (
                    <Badge variant="outline" className="shrink-0 text-xs hidden sm:block">{visit.visit_outcomes.label}</Badge>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
