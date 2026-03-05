import { createClient } from '@/lib/supabase/server'
import { NotificationsList } from '@/components/notifications/notifications-list'

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Only fetch notifications addressed to the current user
  const { data: notifications } = await supabase
    .from('notifications')
    .select('*')
    .eq('recipient_id', user!.id)
    .order('created_at', { ascending: false })

  return <NotificationsList notifications={notifications ?? []} />
}
