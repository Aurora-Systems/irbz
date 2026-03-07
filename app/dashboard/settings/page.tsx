import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SettingsPanel } from '@/components/settings/settings-panel'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
  const isAdmin = profile?.role === 'admin'

  const { data: outcomes } = isAdmin 
    ? await supabase.from('visit_outcomes').select('*').order('sort_order')
    : { data: [] }

  return <SettingsPanel outcomes={outcomes ?? []} isAdmin={isAdmin} />
}
