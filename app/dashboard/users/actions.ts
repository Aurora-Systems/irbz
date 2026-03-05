'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function inviteUserAction(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Check if admin
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return { error: 'Only admins can create users' }

  const email = formData.get('email') as string
  const fullName = formData.get('full_name') as string
  const phone = formData.get('phone') as string || null
  const role = formData.get('role') as string

  // Create user with Supabase Auth using a temp password - user will reset later
  const tempPassword = `IRBZ-${Math.random().toString(36).slice(2, 10)}!Aa1`

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password: tempPassword,
    options: {
      data: {
        full_name: fullName,
        role: role,
      },
      emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ||
        `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/login`,
    },
  })

  if (authError) return { error: authError.message }

  // Update profile with phone and created_by
  if (authData.user) {
    await supabase.from('profiles').update({
      phone,
      created_by: user.id,
    }).eq('id', authData.user.id)
  }

  revalidatePath('/dashboard/users')
  return { success: true, tempPassword }
}

export async function toggleUserActiveAction(userId: string, isActive: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.from('profiles').update({ is_active: isActive }).eq('id', userId)
  if (error) return { error: error.message }

  revalidatePath('/dashboard/users')
  return { success: true }
}
