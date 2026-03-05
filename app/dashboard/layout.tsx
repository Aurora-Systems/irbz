import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { UserProvider } from '@/lib/user-context'
import type { Profile } from '@/lib/types'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Try fetching profile, with a retry for race conditions with the trigger
  let profile = null
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    if (data) {
      profile = data
      break
    }
    // Wait a moment for the trigger to create the profile
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }

  if (!profile) {
    // Profile truly doesn't exist - sign out to avoid redirect loop
    await supabase.auth.signOut()
    redirect('/login')
  }

  if (!profile.is_active) {
    await supabase.auth.signOut()
    redirect('/login')
  }

  return (
    <UserProvider user={profile as Profile}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-14 items-center gap-2 border-b bg-card px-4">
            <SidebarTrigger className="-ml-1" />
          </header>
          <main className="flex-1 overflow-auto p-4 md:p-6">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </UserProvider>
  )
}
