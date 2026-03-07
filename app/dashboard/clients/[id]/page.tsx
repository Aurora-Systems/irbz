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

  const { data: visits } = await admin
    .from('visits')
    .select('*, profiles:consultant_id(full_name), visit_outcomes:outcome_id(label)')
    .eq('client_id', id)
    .order('visit_date', { ascending: false })

  const { data: statusHistory } = await admin
    .from('client_status_history')
    .select('*, profiles:changed_by(full_name)')
    .eq('client_id', id)
    .order('changed_at', { ascending: false })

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
    />
  )
}
