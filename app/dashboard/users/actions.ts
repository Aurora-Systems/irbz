'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'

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

  // Create user with Supabase Admin Auth - this bypasses email confirmation
  const tempPassword = `IRBZ-${Math.random().toString(36).slice(2, 10)}!Aa1`
  const adminClient = createAdminClient()

  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      role: role,
    }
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

export async function adminResetPasswordAction(userId: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user: currentUser } } = await supabase.auth.getUser()
  if (!currentUser) return { error: 'Not authenticated' }

  // Check if admin
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', currentUser.id).single()
  if (profile?.role !== 'admin') return { error: 'Only admins can reset passwords' }

  const password = formData.get('password') as string
  if (!password || password.length < 6) {
    return { error: 'Password must be at least 6 characters' }
  }

  const adminClient = createAdminClient()
  const { error } = await adminClient.auth.admin.updateUserById(userId, {
    password: password,
    email_confirm: true
  })

  if (error) return { error: error.message }

  return { success: true }
}
