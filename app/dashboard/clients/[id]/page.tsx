import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { ClientDetail } from '@/components/clients/client-detail'

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const admin = createAdminClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  const { data: client, error } = await admin
    .from('clients')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !client) notFound()

  // Fetch assignments without the broken FK join (consultant_id → auth.users, not profiles)
  const { data: rawAssignments } = await admin
    .from('client_assignments')
    .select('id, consultant_id, assigned_at, is_active')
    .eq('client_id', id)
    .eq('is_active', true)

  // Fetch consultant names separately and merge
  const consultantIds = rawAssignments?.map(a => a.consultant_id) ?? []
  const { data: assignedProfiles } = consultantIds.length > 0
    ? await admin.from('profiles').select('id, full_name, email').in('id', consultantIds)
    : { data: [] }

  const profileMap = Object.fromEntries((assignedProfiles ?? []).map(p => [p.id, p]))
  const assignments = (rawAssignments ?? []).map(a => ({
    ...a,
    profiles: profileMap[a.consultant_id] ?? null,
  }))

  const { data: rawVisits } = await admin
    .from('visits')
    .select('*, visit_outcomes:outcome_id(label)')
    .eq('client_id', id)
    .order('visit_date', { ascending: false })

  const visitConsultantIds = [...new Set((rawVisits ?? []).map(v => v.consultant_id).filter(Boolean))]
  const { data: visitProfiles } = visitConsultantIds.length > 0
    ? await admin.from('profiles').select('id, full_name').in('id', visitConsultantIds)
    : { data: [] }
  const visitProfileMap = Object.fromEntries((visitProfiles ?? []).map(p => [p.id, p]))
  const visits = (rawVisits ?? []).map(v => ({
    ...v,
    profiles: visitProfileMap[v.consultant_id] ?? null,
  }))

  const { data: rawStatusHistory } = await admin
    .from('client_status_history')
    .select('*')
    .eq('client_id', id)
    .order('changed_at', { ascending: false })

  const statusChangedByIds = [...new Set((rawStatusHistory ?? []).map(h => h.changed_by).filter(Boolean))]
  const { data: statusProfiles } = statusChangedByIds.length > 0
    ? await admin.from('profiles').select('id, full_name').in('id', statusChangedByIds)
    : { data: [] }
  const statusProfileMap = Object.fromEntries((statusProfiles ?? []).map(p => [p.id, p]))
  const statusHistory = (rawStatusHistory ?? []).map(h => ({
    ...h,
    profiles: statusProfileMap[h.changed_by] ?? null,
  }))

  const { data: consultants } = isAdmin
    ? await admin.from('profiles').select('id, full_name').eq('role', 'consultant').eq('is_active', true)
    : { data: [] }

  return (
    <ClientDetail
      client={client}
      assignments={assignments}
      visits={visits ?? []}
      statusHistory={statusHistory ?? []}
      consultants={consultants ?? []}
      isAdmin={isAdmin}
      currentUserId={user!.id}
    />
  )
}
