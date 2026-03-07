import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { DashboardContent } from '@/components/dashboard/dashboard-content'

export default async function DashboardPage() {
  const supabase = await createClient()
  const admin = createAdminClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  // Build visits query — all see all
  const visitsBaseQuery = () =>
    admin.from('visits').select('id, visit_date, consultant_id, outcome_id, is_flagged, flag_resolved, client_id')
  const flaggedBaseQuery = () =>
    admin.from('visits').select('id').eq('is_flagged', true).not('flag_resolved', 'eq', true)

  const [
    { count: totalClients },
    { data: clients },
    { data: visits },
    { data: flaggedVisits },
    { data: consultants },
    { data: outcomes },
  ] = await Promise.all([
    admin.from('clients').select('*', { count: 'exact', head: true }),
    admin.from('clients').select('id, status'),
    visitsBaseQuery(),
    flaggedBaseQuery(),
    admin.from('profiles').select('id, full_name').eq('role', 'consultant').eq('is_active', true),
    admin.from('visit_outcomes').select('id, label'),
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
