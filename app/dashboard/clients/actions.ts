'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'

export async function createClientAction(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const company_name = (formData.get('company_name') as string).trim()
  const force = formData.get('force') === 'true'
  const admin = createAdminClient()

  // Duplicate / similar name detection (skip if user already confirmed)
  if (!force) {
    const nameParts = company_name.split(/\s+/).filter(w => w.length > 2)
    // Build a simple OR filter: any word from the name appears in existing names
    const filters = nameParts.map(w => `company_name.ilike.%${w}%`).join(',')
    const { data: similar } = filters
      ? await admin.from('clients').select('id, company_name').or(filters)
      : { data: [] }

    if (similar && similar.length > 0) {
      // Case-insensitive exact-ish match first, then substring matches
      const exactMatch = similar.find(
        c => c.company_name.toLowerCase() === company_name.toLowerCase()
      )
      return {
        duplicates: similar.map(c => ({ id: c.id, company_name: c.company_name })),
        exactMatch: !!exactMatch,
      }
    }
  }

  const { data: newClient, error } = await admin.from('clients').insert({
    company_name,
    contact_person: formData.get('contact_person') as string || null,
    phone: formData.get('phone') as string || null,
    email: formData.get('email') as string || null,
    address: formData.get('address') as string || null,
    industry: formData.get('industry') as string || null,
    notes: formData.get('notes') as string || null,
    status: 'new',
    created_by: user.id,
  }).select('id').single()

  if (error) return { error: error.message }

  // Check if adding user is a consultant — if so, auto-assign them
  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role === 'consultant' && newClient?.id) {
    await admin.from('client_assignments').insert({
      client_id: newClient.id,
      consultant_id: user.id,
      assigned_by: user.id,
    })
  }

  revalidatePath('/dashboard/clients')
  return { success: true }
}

export async function updateClientAction(clientId: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const admin = createAdminClient()
  const { error } = await admin.from('clients').update({
    company_name: formData.get('company_name') as string,
    contact_person: formData.get('contact_person') as string || null,
    phone: formData.get('phone') as string || null,
    email: formData.get('email') as string || null,
    address: formData.get('address') as string || null,
    industry: formData.get('industry') as string || null,
    notes: formData.get('notes') as string || null,
  }).eq('id', clientId)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/clients')
  revalidatePath(`/dashboard/clients/${clientId}`)
  return { success: true }
}

export async function updateClientStatusAction(clientId: string, newStatus: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const admin = createAdminClient()
  // Get current status
  const { data: client } = await admin.from('clients').select('status').eq('id', clientId).single()

  const { error } = await admin.from('clients').update({ status: newStatus }).eq('id', clientId)
  if (error) return { error: error.message }

  // Log status change
  await admin.from('client_status_history').insert({
    client_id: clientId,
    changed_by: user.id,
    previous_status: client?.status || null,
    new_status: newStatus,
  })

  revalidatePath('/dashboard/clients')
  revalidatePath(`/dashboard/clients/${clientId}`)
  return { success: true }
}

export async function assignConsultantAction(clientId: string, consultantId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Check if already assigned
  const { data: existing } = await supabase.from('client_assignments')
    .select('id')
    .eq('client_id', clientId)
    .eq('consultant_id', consultantId)
    .eq('is_active', true)
    .single()

  if (existing) return { error: 'Consultant already assigned' }

  const { error } = await supabase.from('client_assignments').insert({
    client_id: clientId,
    consultant_id: consultantId,
    assigned_by: user.id,
  })

  if (error) return { error: error.message }

  // Notify consultant
  const { data: clientData } = await supabase.from('clients').select('company_name').eq('id', clientId).single()
  await supabase.from('notifications').insert({
    recipient_id: consultantId,
    type: 'client_assigned',
    message: `You have been assigned to client: ${clientData?.company_name}`,
    reference_id: clientId,
    reference_type: 'client',
  })

  revalidatePath(`/dashboard/clients/${clientId}`)
  return { success: true }
}

export async function assignMultipleConsultantsAction(clientId: string, consultantIds: string[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }
  if (!consultantIds.length) return { error: 'No consultants selected' }

  const admin = createAdminClient()
  const { data: clientData } = await admin.from('clients').select('company_name').eq('id', clientId).single()

  const results = await Promise.all(
    consultantIds.map(async (consultantId) => {
      // Skip if already assigned
      const { data: existing } = await admin.from('client_assignments')
        .select('id')
        .eq('client_id', clientId)
        .eq('consultant_id', consultantId)
        .eq('is_active', true)
        .single()
      if (existing) return null

      const { error } = await admin.from('client_assignments').insert({
        client_id: clientId,
        consultant_id: consultantId,
        assigned_by: user.id,
      })
      if (error) return error.message

      await admin.from('notifications').insert({
        recipient_id: consultantId,
        type: 'client_assigned',
        message: `You have been assigned to client: ${clientData?.company_name}`,
        reference_id: clientId,
        reference_type: 'client',
      })
      return null
    })
  )

  const errors = results.filter(Boolean)
  revalidatePath(`/dashboard/clients/${clientId}`)
  if (errors.length) return { error: errors.join(', ') }
  return { success: true }
}

export async function unassignConsultantAction(assignmentId: string, clientId: string) {
  const supabase = await createClient()

  const { error } = await supabase.from('client_assignments')
    .update({ is_active: false })
    .eq('id', assignmentId)

  if (error) return { error: error.message }

  revalidatePath(`/dashboard/clients/${clientId}`)
  return { success: true }
}

export async function deleteClientAction(clientId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Guard: only admins can delete clients
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return { error: 'Unauthorized' }

  // Use service role client to bypass RLS for all deletions
  const admin = createAdminClient()

  // Delete in dependency order to avoid FK violations
  await admin.from('notifications').delete().eq('reference_id', clientId).eq('reference_type', 'client')
  await admin.from('client_status_history').delete().eq('client_id', clientId)
  await admin.from('client_assignments').delete().eq('client_id', clientId)
  await admin.from('visits').delete().eq('client_id', clientId)

  const { error } = await admin.from('clients').delete().eq('id', clientId)
  if (error) return { error: error.message }

  revalidatePath('/dashboard/clients')
  return { success: true }
}

