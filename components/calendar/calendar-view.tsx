'use client'

import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { VISIT_TYPE_LABELS, type VisitType } from '@/lib/types'
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek,
  endOfWeek, isSameMonth, isSameDay, addMonths, subMonths, parseISO
} from 'date-fns'
import Link from 'next/link'

interface VisitEvent {
  id: string
  visit_date: string
  visit_type: VisitType
  client_id: string
  consultant_id: string
  clients: { company_name: string } | null
  profiles: { full_name: string } | null
}

interface Props {
  visits: VisitEvent[]
  consultants: { id: string; full_name: string }[]
  isAdmin: boolean
}

export function CalendarView({ visits, consultants, isAdmin }: Props) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [consultantFilter, setConsultantFilter] = useState<string>('all')

  const filtered = useMemo(() => {
    if (consultantFilter === 'all') return visits
    return visits.filter(v => v.consultant_id === consultantFilter)
  }, [visits, consultantFilter])

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: calStart, end: calEnd })

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  function getVisitsForDay(day: Date) {
    return filtered.filter(v => isSameDay(parseISO(v.visit_date), day))
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Calendar</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin ? 'All scheduled visits' : 'Your scheduled visits'}
          </p>
        </div>
        {isAdmin && consultants.length > 0 && (
          <Select value={consultantFilter} onValueChange={setConsultantFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All consultants" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Consultants</SelectItem>
              {consultants.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-base">{format(currentMonth, 'MMMM yyyy')}</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden">
            {dayNames.map(d => (
              <div key={d} className="bg-muted p-2 text-center text-xs font-medium text-muted-foreground">
                {d}
              </div>
            ))}
            {days.map(day => {
              const dayVisits = getVisitsForDay(day)
              const isToday = isSameDay(day, new Date())
              const isCurrentMonth = isSameMonth(day, currentMonth)

              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[80px] bg-card p-1 ${!isCurrentMonth ? 'opacity-40' : ''} ${isToday ? 'ring-2 ring-primary ring-inset' : ''}`}
                >
                  <p className={`text-xs font-medium mb-1 ${isToday ? 'text-primary' : 'text-foreground'}`}>
                    {format(day, 'd')}
                  </p>
                  <div className="flex flex-col gap-0.5">
                    {dayVisits.slice(0, 3).map(v => (
                      <Link key={v.id} href={`/dashboard/visits/${v.id}`}>
                        <Badge variant="secondary" className="w-full justify-start truncate text-[10px] py-0 cursor-pointer hover:bg-primary/20">
                          {v.clients?.company_name?.slice(0, 12)}
                        </Badge>
                      </Link>
                    ))}
                    {dayVisits.length > 3 && (
                      <p className="text-[10px] text-muted-foreground">+{dayVisits.length - 3} more</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
