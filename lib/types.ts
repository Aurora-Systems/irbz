export type UserRole = 'admin' | 'consultant'

export type ClientStatus = 'new' | 'contacted' | 'visited' | 'engaged' | 'in_progress' | 'completed' | 'lost'

export type VisitType = 'in_person' | 'phone_call' | 'virtual' | 'email_followup'

export type NotificationType = 'flag_raised' | 'client_assigned' | 'clash_warning' | 'request_access'

export interface Profile {
  id: string
  full_name: string
  email: string
  phone: string | null
  role: UserRole
  is_active: boolean
  created_at: string
  created_by: string | null
}

export interface Client {
  id: string
  company_name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
  industry: string | null
  status: ClientStatus
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface ClientAssignment {
  id: string
  client_id: string
  consultant_id: string
  assigned_by: string | null
  assigned_at: string
  is_active: boolean
}

export interface Visit {
  id: string
  client_id: string
  consultant_id: string
  visit_date: string
  visit_type: VisitType
  outcome_id: string | null
  notes: string | null
  document_url: string | null
  is_flagged: boolean
  flag_reason: string | null
  flag_resolved: boolean
  flag_resolved_by: string | null
  flag_resolution_note: string | null
  created_at: string
  updated_at: string
}

export interface VisitOutcome {
  id: string
  label: string
  is_active: boolean
  sort_order: number
}

export interface ClientStatusHistory {
  id: string
  client_id: string
  changed_by: string | null
  previous_status: string | null
  new_status: string
  changed_at: string
  note: string | null
}

export interface Notification {
  id: string
  recipient_id: string
  type: NotificationType
  message: string
  reference_id: string | null
  reference_type: string | null
  is_read: boolean
  created_at: string
}

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  visited: 'Visited',
  engaged: 'Engaged',
  in_progress: 'In Progress',
  completed: 'Completed',
  lost: 'Lost',
}

export const VISIT_TYPE_LABELS: Record<VisitType, string> = {
  in_person: 'In-Person',
  phone_call: 'Phone Call',
  virtual: 'Virtual/Video',
  email_followup: 'Email Follow-up',
}

export const CLIENT_STATUS_COLORS: Record<ClientStatus, string> = {
  new: 'bg-blue-100 text-blue-800',
  contacted: 'bg-yellow-100 text-yellow-800',
  visited: 'bg-indigo-100 text-indigo-800',
  engaged: 'bg-emerald-100 text-emerald-800',
  in_progress: 'bg-orange-100 text-orange-800',
  completed: 'bg-green-100 text-green-800',
  lost: 'bg-red-100 text-red-800',
}
