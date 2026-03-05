import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { VisitsList } from '@/components/visits/visits-list'

export default async function FlaggedPage() {
  const supabase = await createClient()
  const admin = createAdminClient()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'
  console.log('[FLAGGED DEBUG] isAdmin:', isAdmin, '| profile:', profile)

  let rawVisits: any[] = []

  if (isAdmin) {
    const { data, error } = await admin
      .from('visits')
      .select('*, clients:client_id(company_name), visit_outcomes:outcome_id(label)')
      .eq('is_flagged', true)
      .order('created_at', { ascending: false })
    console.log('[FLAGGED DEBUG] admin visits:', data?.length, 'error:', error)
    rawVisits = data ?? []
  } else {
    const { data: assignments } = await supabase
      .from('client_assignments')
      .select('client_id')
      .eq('consultant_id', user!.id)
      .eq('is_active', true)

    const clientIds = (assignments ?? []).map((a: any) => a.client_id)

    if (clientIds.length > 0) {
      const { data, error } = await admin
        .from('visits')
        .select('*, clients:client_id(company_name), visit_outcomes:outcome_id(label)')
        .eq('is_flagged', true)
        .in('client_id', clientIds)
        .order('created_at', { ascending: false })
      console.log('[FLAGGED DEBUG] consultant visits:', data?.length, 'error:', error, 'clientIds:', clientIds)
      rawVisits = data ?? []
    }
  }

  const consultantIds = [...new Set(rawVisits.map((v: any) => v.consultant_id).filter(Boolean))]
  const { data: consultantProfiles } = consultantIds.length > 0
    ? await admin.from('profiles').select('id, full_name').in('id', consultantIds)
    : { data: [] }

  const profileMap = Object.fromEntries((consultantProfiles ?? []).map((p: any) => [p.id, p]))
  const visits = rawVisits.map((v: any) => ({ ...v, profiles: profileMap[v.consultant_id] ?? null }))

  const { data: outcomes } = await admin.from('visit_outcomes').select('*').eq('is_active', true)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Flagged Visits</h1>
        <p className="text-sm text-muted-foreground">Visits that need attention or have been resolved</p>
      </div>
      <VisitsList visits={visits} outcomes={outcomes ?? []} isAdmin={isAdmin} />
    </div>
  )
}
