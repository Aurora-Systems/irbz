import { createClient } from '@/lib/supabase/server'
import { DashboardContent } from '@/components/dashboard/dashboard-content'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  // Build visits query — admins see all, consultants see only their own
  const visitsBaseQuery = () =>
    supabase.from('visits').select('id, visit_date, consultant_id, outcome_id, is_flagged, flag_resolved, client_id')
  const flaggedBaseQuery = () =>
    supabase.from('visits').select('id').eq('is_flagged', true).eq('flag_resolved', false)

  const [
    { count: totalClients },
    { data: clients },
    { data: visits },
    { data: flaggedVisits },
    { data: consultants },
    { data: outcomes },
  ] = await Promise.all([
    isAdmin
      ? supabase.from('clients').select('*', { count: 'exact', head: true })
      : supabase.from('client_assignments').select('*', { count: 'exact', head: true }).eq('consultant_id', user!.id).eq('is_active', true),
    isAdmin
      ? supabase.from('clients').select('id, status')
      : supabase.from('client_assignments').select('clients:client_id(id, status)').eq('consultant_id', user!.id).eq('is_active', true).then(r => ({ data: r.data?.map(a => a.clients).filter(Boolean) ?? [] })),
    isAdmin
      ? visitsBaseQuery()
      : visitsBaseQuery().eq('consultant_id', user!.id),
    isAdmin
      ? flaggedBaseQuery()
      : flaggedBaseQuery().eq('consultant_id', user!.id),
    isAdmin
      ? supabase.from('profiles').select('id, full_name').eq('role', 'consultant').eq('is_active', true)
      : Promise.resolve({ data: [] }),
    supabase.from('visit_outcomes').select('id, label'),
  ])

  return (
    <DashboardContent
      isAdmin={isAdmin}
      totalClients={totalClients ?? 0}
      clients={(clients as { id: string; status: string }[]) ?? []}
      visits={visits ?? []}
      flaggedCount={flaggedVisits?.length ?? 0}
      consultants={(consultants as { id: string; full_name: string }[]) ?? []}
      outcomes={outcomes ?? []}
    />
  )
}
