import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { CalendarView } from '@/components/calendar/calendar-view'

export default async function CalendarPage() {
  const supabase = await createClient()
  const admin = createAdminClient()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  let rawVisits: any[] = []

  if (isAdmin) {
    const { data } = await admin
      .from('visits')
      .select('id, visit_date, visit_type, client_id, consultant_id, clients:client_id(company_name)')
      .order('visit_date', { ascending: true })
    rawVisits = data ?? []
  } else {
    const { data: assignments } = await supabase
      .from('client_assignments')
      .select('client_id')
      .eq('consultant_id', user!.id)
      .eq('is_active', true)

    const clientIds = (assignments ?? []).map((a: any) => a.client_id)

    if (clientIds.length > 0) {
      const { data } = await admin
        .from('visits')
        .select('id, visit_date, visit_type, client_id, consultant_id, clients:client_id(company_name)')
        .in('client_id', clientIds)
        .order('visit_date', { ascending: true })
      rawVisits = data ?? []
    }
  }

  const consultantIds = [...new Set(rawVisits.map((v: any) => v.consultant_id).filter(Boolean))]
  const { data: consultantProfiles } = consultantIds.length > 0
    ? await admin.from('profiles').select('id, full_name').in('id', consultantIds)
    : { data: [] }

  const profileMap = Object.fromEntries((consultantProfiles ?? []).map((p: any) => [p.id, p]))
  const visits = rawVisits.map((v: any) => ({ ...v, profiles: profileMap[v.consultant_id] ?? null }))

  const { data: consultants } = isAdmin
    ? await admin.from('profiles').select('id, full_name').eq('role', 'consultant').eq('is_active', true)
    : { data: [] }

  return (
    <CalendarView visits={visits} consultants={consultants ?? []} isAdmin={isAdmin} />
  )
}
