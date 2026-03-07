import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { ClientsList } from '@/components/clients/clients-list'

export default async function ClientsPage() {
  const supabase = await createClient()
  const admin = createAdminClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  // All roles see all clients — use admin client to bypass RLS
  const { data } = await admin
    .from('clients')
    .select(`
      *,
      client_assignments(id, consultant_id, is_active)
    `)
    .order('created_at', { ascending: false })
  const clients = data ?? []

  const { data: consultants } = isAdmin
    ? await admin.from('profiles').select('id, full_name').eq('role', 'consultant').eq('is_active', true)
    : { data: [] }

  return (
    <ClientsList
      clients={clients}
      consultants={consultants ?? []}
      isAdmin={isAdmin}
      currentUserId={user!.id}
    />
  )
}
