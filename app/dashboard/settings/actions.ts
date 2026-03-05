'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function addOutcomeAction(formData: FormData) {
  const supabase = await createClient()
  const label = formData.get('label') as string
  const sortOrder = parseInt(formData.get('sort_order') as string) || 0

  const { error } = await supabase.from('visit_outcomes').insert({ label, sort_order: sortOrder })
  if (error) return { error: error.message }

  revalidatePath('/dashboard/settings')
  return { success: true }
}

export async function toggleOutcomeAction(id: string, isActive: boolean) {
  const supabase = await createClient()
  const { error } = await supabase.from('visit_outcomes').update({ is_active: isActive }).eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/dashboard/settings')
  return { success: true }
}

export async function updateOutcomeAction(id: string, formData: FormData) {
  const supabase = await createClient()
  const label = formData.get('label') as string
  const sortOrder = parseInt(formData.get('sort_order') as string) || 0

  const { error } = await supabase.from('visit_outcomes').update({ label, sort_order: sortOrder }).eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/dashboard/settings')
  return { success: true }
}
