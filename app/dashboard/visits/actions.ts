'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { format } from 'date-fns'

export async function createVisitAction(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const clientId = formData.get('client_id') as string
  const visitDate = formData.get('visit_date') as string
  const visitType = formData.get('visit_type') as string
  const outcomeId = formData.get('outcome_id') as string || null
  const notes = formData.get('notes') as string || null

  // Security check: ensure consultant is assigned to the client
  // (unless admin)
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role === 'consultant') {
    const { data: assignment } = await supabase
      .from('client_assignments')
      .select('id')
      .eq('client_id', clientId)
      .eq('consultant_id', user.id)
      .eq('is_active', true)
      .single()
    
    if (!assignment) {
      return { error: 'You must be assigned to this client to log a visit. Please ask an admin to assign you.' }
    }
  }

  // Clash detection: warn if another consultant visited same client same day
  const dateStr = format(new Date(visitDate), 'yyyy-MM-dd')
  const { data: clashes } = await supabase
    .from('visits')
    .select('id, consultant_id, profiles:consultant_id(full_name)')
    .eq('client_id', clientId)
    .neq('consultant_id', user.id)
    .gte('visit_date', `${dateStr}T00:00:00`)
    .lte('visit_date', `${dateStr}T23:59:59`)

  let clashWarning: string | null = null
  if (clashes && clashes.length > 0) {
    const names = (clashes as any[])
      .map(c => Array.isArray(c.profiles) ? c.profiles[0]?.full_name : c.profiles?.full_name)
      .filter(Boolean)
      .join(', ')
    clashWarning = `Warning: ${names} already visited this client on the same day.`

    // Notify admins
    const { data: admins } = await supabase.from('profiles').select('id').eq('role', 'admin')
    if (admins) {
      const { data: clientData } = await supabase.from('clients').select('company_name').eq('id', clientId).single()
      for (const admin of admins) {
        await supabase.from('notifications').insert({
          recipient_id: admin.id,
          type: 'clash_warning',
          message: `Clash detected: Multiple consultants visited ${clientData?.company_name} on ${dateStr}`,
          reference_id: clientId,
          reference_type: 'client',
        })
      }
    }
  }

  const { error } = await supabase.from('visits').insert({
    client_id: clientId,
    consultant_id: user.id,
    visit_date: visitDate,
    visit_type: visitType,
    outcome_id: outcomeId,
    notes,
  })

  if (error) return { error: error.message }

  revalidatePath('/dashboard/visits')
  revalidatePath(`/dashboard/clients/${clientId}`)
  revalidatePath('/dashboard')
  return { success: true, clashWarning }
}

export async function flagVisitAction(visitId: string, reason: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const adminClient = createAdminClient()
  const { error } = await adminClient.from('visits').update({
    is_flagged: true,
    flag_reason: reason,
  }).eq('id', visitId)

  if (error) return { error: error.message }

  // Notify admins
  const { data: admins } = await adminClient.from('profiles').select('id').eq('role', 'admin')
  if (admins) {
    for (const admin of admins) {
      await adminClient.from('notifications').insert({
        recipient_id: admin.id,
        type: 'flag_raised',
        message: `A visit has been flagged: ${reason}`,
        reference_id: visitId,
        reference_type: 'visit',
      })
    }
  }

  revalidatePath('/dashboard/visits')
  revalidatePath('/dashboard/flagged')
  return { success: true }
}

export async function resolveFlagAction(visitId: string, resolutionNote: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const adminClient = createAdminClient()
  const { error } = await adminClient.from('visits').update({
    flag_resolved: true,
    flag_resolved_by: user.id,
    flag_resolution_note: resolutionNote,
  }).eq('id', visitId)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/visits')
  revalidatePath('/dashboard/flagged')
  return { success: true }
}
