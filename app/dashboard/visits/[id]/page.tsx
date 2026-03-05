import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { VisitDetail } from '@/components/visits/visit-detail'

export default async function VisitDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const admin = createAdminClient()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  // Fetch the visit using admin client to bypass RLS
  const { data: rawVisit, error } = await admin
    .from('visits')
    .select('*, clients:client_id(company_name), visit_outcomes:outcome_id(label)')
    .eq('id', id)
    .single()

  if (error || !rawVisit) notFound()

  // For consultants: verify they are assigned to this visit's client
  if (!isAdmin) {
    const { data: assignment } = await supabase
      .from('client_assignments')
      .select('id')
      .eq('client_id', rawVisit.client_id)
      .eq('consultant_id', user!.id)
      .eq('is_active', true)
      .single()

    if (!assignment) notFound()
  }

  // Fetch consultant name separately
  const { data: consultantProfile } = await admin
    .from('profiles')
    .select('full_name')
    .eq('id', rawVisit.consultant_id)
    .single()

  // Fetch flag resolver name if applicable
  const { data: resolverProfile } = rawVisit.flag_resolved_by
    ? await admin.from('profiles').select('full_name').eq('id', rawVisit.flag_resolved_by).single()
    : { data: null }

  const visit = {
    ...rawVisit,
    profiles: consultantProfile ?? null,
    flag_resolver: resolverProfile ?? null,
  }

  return <VisitDetail visit={visit} isAdmin={isAdmin} />
}
