import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { VisitsList } from '@/components/visits/visits-list'

export default async function VisitsPage() {
  const supabase = await createClient()
  const admin = createAdminClient()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  let rawVisits: any[] = []

  // All roles see all visits — use admin client to fetch all
  const { data } = await admin
    .from('visits')
    .select('*, clients:client_id(company_name), visit_outcomes:outcome_id(label)')
    .order('visit_date', { ascending: false })
  rawVisits = data ?? []

  // Fetch consultant names separately and merge
  const consultantIds = [...new Set(rawVisits.map((v: any) => v.consultant_id).filter(Boolean))]
  const { data: consultantProfiles } = consultantIds.length > 0
    ? await admin.from('profiles').select('id, full_name').in('id', consultantIds)
    : { data: [] }

  const profileMap = Object.fromEntries((consultantProfiles ?? []).map((p: any) => [p.id, p]))
  const visits = rawVisits.map((v: any) => ({ ...v, profiles: profileMap[v.consultant_id] ?? null }))

  const { data: outcomes } = await admin.from('visit_outcomes').select('*').eq('is_active', true).order('sort_order')

  return (
    <VisitsList visits={visits} outcomes={outcomes ?? []} isAdmin={isAdmin} />
  )
}
