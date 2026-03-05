import { createClient } from '@/lib/supabase/server'
import { ClientsList } from '@/components/clients/clients-list'

export default async function ClientsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  let clients: any[] = []

  if (isAdmin) {
    const { data } = await supabase
      .from('clients')
      .select(`
        *,
        client_assignments(id, consultant_id, is_active)
      `)
      .order('created_at', { ascending: false })
    clients = data ?? []
  } else {
    const { data: assignments } = await supabase
      .from('client_assignments')
      .select(`
        client_id,
        clients:client_id(
          *,
          client_assignments(id, consultant_id, is_active)
        )
      `)
      .eq('consultant_id', user!.id)
      .eq('is_active', true)
    clients = assignments?.map(a => a.clients).filter(Boolean) ?? []
  }

  const { data: consultants } = isAdmin
    ? await supabase.from('profiles').select('id, full_name').eq('role', 'consultant').eq('is_active', true)
    : { data: [] }

  return (
    <ClientsList
      clients={clients}
      consultants={consultants ?? []}
      isAdmin={isAdmin}
    />
  )
}
