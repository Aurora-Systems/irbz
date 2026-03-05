'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, ClipboardList, Flag, Users, TrendingUp } from 'lucide-react'
import { CLIENT_STATUS_LABELS, type ClientStatus } from '@/lib/types'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid,
} from 'recharts'
import { startOfWeek, startOfMonth, isAfter, parseISO, format, subDays, eachDayOfInterval } from 'date-fns'

const CHART_COLORS = [
  'oklch(0.30 0.10 260)',
  'oklch(0.55 0.22 25)',
  'oklch(0.60 0.10 180)',
  'oklch(0.70 0.15 80)',
  'oklch(0.50 0.15 300)',
  'oklch(0.45 0.12 220)',
  'oklch(0.65 0.18 40)',
]

interface Props {
  isAdmin: boolean
  totalClients: number
  clients: { id: string; status: string }[]
  visits: { id: string; visit_date: string; consultant_id: string; outcome_id: string | null; is_flagged: boolean; flag_resolved: boolean; client_id: string }[]
  flaggedCount: number
  consultants: { id: string; full_name: string }[]
  outcomes: { id: string; label: string }[]
}

export function DashboardContent({ isAdmin, totalClients, clients, visits, flaggedCount, consultants, outcomes }: Props) {
  const now = new Date()
  const weekStart = startOfWeek(now, { weekStartsOn: 1 })
  const monthStart = startOfMonth(now)

  const visitsThisWeek = visits.filter(v => isAfter(parseISO(v.visit_date), weekStart)).length
  const visitsThisMonth = visits.filter(v => isAfter(parseISO(v.visit_date), monthStart)).length

  // Pipeline data
  const pipelineData = useMemo(() => {
    const counts: Record<string, number> = {}
    clients.forEach(c => {
      counts[c.status] = (counts[c.status] || 0) + 1
    })
    return Object.entries(CLIENT_STATUS_LABELS).map(([key, label]) => ({
      name: label,
      value: counts[key] || 0,
    }))
  }, [clients])

  // Outcome pie data
  const outcomeData = useMemo(() => {
    const counts: Record<string, number> = {}
    visits.forEach(v => {
      if (v.outcome_id) {
        const outcome = outcomes.find(o => o.id === v.outcome_id)
        const label = outcome?.label || 'Unknown'
        counts[label] = (counts[label] || 0) + 1
      }
    })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [visits, outcomes])

  // Activity over last 30 days
  const activityData = useMemo(() => {
    const days = eachDayOfInterval({ start: subDays(now, 29), end: now })
    return days.map(day => {
      const dayStr = format(day, 'yyyy-MM-dd')
      const count = visits.filter(v => format(parseISO(v.visit_date), 'yyyy-MM-dd') === dayStr).length
      return { date: format(day, 'MMM dd'), visits: count }
    })
  }, [visits, now])

  // Visits per consultant (admin only)
  const consultantData = useMemo(() => {
    if (!isAdmin) return []
    const counts: Record<string, number> = {}
    visits.forEach(v => {
      counts[v.consultant_id] = (counts[v.consultant_id] || 0) + 1
    })
    return consultants.map(c => ({
      name: c.full_name.split(' ')[0],
      visits: counts[c.id] || 0,
    })).sort((a, b) => b.visits - a.visits)
  }, [visits, consultants, isAdmin])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          {isAdmin ? 'Overview of all business activity' : 'Your activity overview'}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Clients</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{totalClients}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Visits This Week</CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{visitsThisWeek}</div>
            <p className="text-xs text-muted-foreground">{visitsThisMonth} this month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Flags</CardTitle>
            <Flag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{flaggedCount}</div>
          </CardContent>
        </Card>
        {isAdmin && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Consultants</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{consultants.length}</div>
            </CardContent>
          </Card>
        )}
        {!isAdmin && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Visits</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{visits.length}</div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Client Pipeline */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Client Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={pipelineData} layout="vertical">
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="oklch(0.30 0.10 260)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Visit Outcomes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Visit Outcomes</CardTitle>
          </CardHeader>
          <CardContent>
            {outcomeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={outcomeData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {outcomeData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                No visit data yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activity Over Time */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Activity Over Time (Last 30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} interval={4} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="visits" stroke="oklch(0.30 0.10 260)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Visits per Consultant (admin only) */}
        {isAdmin && consultantData.length > 0 && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Visits per Consultant</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={consultantData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="visits" fill="oklch(0.55 0.22 25)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
