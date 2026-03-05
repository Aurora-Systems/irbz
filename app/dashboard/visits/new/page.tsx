import { createClient } from '@/lib/supabase/server'
import { NewVisitForm } from '@/components/visits/new-visit-form'

export default async function NewVisitPage({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  const { client: preselectedClient } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  // Get clients this user can log visits for
  let clients
  if (isAdmin) {
    const { data } = await supabase.from('clients').select('id, company_name').order('company_name')
    clients = data ?? []
  } else {
    const { data } = await supabase
      .from('client_assignments')
      .select('client_id, clients:client_id(id, company_name)')
      .eq('consultant_id', user!.id)
      .eq('is_active', true)
    clients = data?.map(a => a.clients).filter(Boolean) as { id: string; company_name: string }[] ?? []
  }

  const { data: outcomes } = await supabase.from('visit_outcomes').select('*').eq('is_active', true).order('sort_order')

  return (
    <NewVisitForm
      clients={clients}
      outcomes={outcomes ?? []}
      preselectedClientId={preselectedClient || null}
    />
  )
}
