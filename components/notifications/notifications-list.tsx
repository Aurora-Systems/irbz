'use client'

import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Bell, Flag, Users, AlertTriangle, Mail, Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { formatDistanceToNow } from 'date-fns'
import type { Notification } from '@/lib/types'

const ICON_MAP = {
  flag_raised: Flag,
  client_assigned: Users,
  clash_warning: AlertTriangle,
  request_access: Mail,
} as const

interface Props {
  notifications: Notification[]
}

export function NotificationsList({ notifications }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const unreadCount = notifications.filter(n => !n.is_read).length

  async function markAsRead(id: string) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    router.refresh()
  }

  async function markAllRead() {
    const unread = notifications.filter(n => !n.is_read)
    for (const n of unread) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', n.id)
    }
    toast.success('All notifications marked as read')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
          <p className="text-sm text-muted-foreground">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <Check className="mr-2 h-4 w-4" />
            Mark All Read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bell className="h-12 w-12 text-muted-foreground/30" />
            <p className="mt-3 text-sm text-muted-foreground">No notifications</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {notifications.map(n => {
            const Icon = ICON_MAP[n.type] || Bell
            return (
              <Card key={n.id} className={`transition-colors ${!n.is_read ? 'bg-primary/5 border-l-4 border-l-primary' : ''}`}>
                <CardContent className="flex items-start gap-3 py-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 shrink-0">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${!n.is_read ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
                      {n.message}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  {!n.is_read && (
                    <Button variant="ghost" size="sm" onClick={() => markAsRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
