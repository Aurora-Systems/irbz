'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Search, Building2 } from 'lucide-react'
import { CLIENT_STATUS_LABELS, CLIENT_STATUS_COLORS, type ClientStatus } from '@/lib/types'
import { ClientFormDialog } from './client-form-dialog'
import { format } from 'date-fns'

interface ClientRow {
  id: string
  company_name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  status: ClientStatus
  industry: string | null
  created_at: string
  client_assignments: { id: string; consultant_id: string; is_active: boolean }[]
}

interface Props {
  clients: ClientRow[]
  consultants: { id: string; full_name: string }[]
  isAdmin: boolean
  currentUserId: string
}

export function ClientsList({ clients, consultants, isAdmin, currentUserId }: Props) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  const filtered = clients.filter(c => {
    const matchesSearch =
      c.company_name.toLowerCase().includes(search.toLowerCase()) ||
      c.contact_person?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Clients</h1>
          <p className="text-sm text-muted-foreground">{clients.length} total clients</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Client
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, contact or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.entries(CLIENT_STATUS_LABELS).map(([key, label]) => (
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
              <TableHead>Company</TableHead>
              <TableHead>Contact Person</TableHead>
              <TableHead className="hidden md:table-cell">Phone</TableHead>
              <TableHead className="hidden lg:table-cell">Industry</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden sm:table-cell text-center">Consultants</TableHead>
              <TableHead className="hidden lg:table-cell">Added</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Building2 className="h-10 w-10 opacity-20" />
                    <p className="text-sm">No clients found</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map(client => {
                const activeAssignments = client.client_assignments.filter(a => a.is_active)
                const isMyClient = activeAssignments.some(a => a.consultant_id === currentUserId)
                return (
                  <TableRow
                    key={client.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => window.location.href = `/dashboard/clients/${client.id}`}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{client.company_name}</span>
                        {isMyClient && (
                          <Badge variant="outline" className="text-xs text-primary border-primary/40 hidden sm:inline-flex">
                            Mine
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {client.contact_person || <span className="opacity-40">—</span>}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">
                      {client.phone || <span className="opacity-40">—</span>}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {client.industry || <span className="opacity-40">—</span>}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={`text-xs ${CLIENT_STATUS_COLORS[client.status]}`}>
                        {CLIENT_STATUS_LABELS[client.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-center text-muted-foreground text-sm">
                      {activeAssignments.length > 0 ? activeAssignments.length : <span className="opacity-40">—</span>}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                      {format(new Date(client.created_at), 'MMM d, yyyy')}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {showCreateDialog && (
        <ClientFormDialog
          open={showCreateDialog}
          onOpenChange={setShowCreateDialog}
          isAdmin={isAdmin}
        />
      )}
    </div>
  )
}
