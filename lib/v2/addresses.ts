import type { SupabaseClient } from '@supabase/supabase-js'
import { isValidUuid, sanitizeText } from '@/lib/security'

export interface CustomerAddressV2 {
  id: string
  street: string
  number: string
  apartment?: string | null
  district: string
  city: string
  phone: string
  is_default: boolean
  formatted_address?: string | null
  google_place_id?: string | null
  latitude?: number | null
  longitude?: number | null
  location_source?: string | null
  reference_note?: string | null
}

export interface AddressFormDataV2 {
  street: string
  number: string
  apartment: string
  district: string
  city: string
  phone: string
  is_default: boolean
  formatted_address?: string
  google_place_id?: string
  latitude?: number
  longitude?: number
  location_source?: string
  reference_note?: string
}

export async function getCustomerAddressesV2(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })

  if (error) throw error
  return (data || []) as CustomerAddressV2[]
}

export async function saveCustomerAddressV2(
  supabase: SupabaseClient,
  userId: string,
  formData: AddressFormDataV2,
  addressId?: string | null,
) {
  const safeFormData = {
    street: sanitizeText(formData.street, 160),
    number: sanitizeText(formData.number, 30),
    apartment: sanitizeText(formData.apartment, 80),
    district: sanitizeText(formData.district, 100),
    city: sanitizeText(formData.city, 100),
    phone: sanitizeText(formData.phone, 30),
    is_default: Boolean(formData.is_default),
    formatted_address: formData.formatted_address ? sanitizeText(formData.formatted_address, 250) : null,
    google_place_id: formData.google_place_id ? sanitizeText(formData.google_place_id, 250) : null,
    latitude: typeof formData.latitude === 'number' ? formData.latitude : null,
    longitude: typeof formData.longitude === 'number' ? formData.longitude : null,
    location_source: formData.location_source ? sanitizeText(formData.location_source, 20) : 'manual',
    reference_note: formData.reference_note ? sanitizeText(formData.reference_note, 250) : null,
  }

  if (addressId) {
    if (!isValidUuid(addressId)) throw new Error('Dirección inválida.')

    const { error } = await supabase
      .from('addresses')
      .update(safeFormData)
      .eq('id', addressId)
      .eq('user_id', userId)

    if (error) throw error
    return
  }

  const { error } = await supabase.from('addresses').insert([{ ...safeFormData, user_id: userId }])
  if (error) throw error
}

export async function deleteCustomerAddressV2(supabase: SupabaseClient, userId: string, addressId: string) {
  if (!isValidUuid(addressId)) throw new Error('Dirección inválida.')

  const { error } = await supabase.from('addresses').delete().eq('id', addressId).eq('user_id', userId)
  if (error) throw error
}

export async function setDefaultCustomerAddressV2(supabase: SupabaseClient, userId: string, addressId: string) {
  if (!isValidUuid(addressId)) throw new Error('Dirección inválida.')

  const { error: resetError } = await supabase.from('addresses').update({ is_default: false }).eq('user_id', userId)
  if (resetError) throw resetError

  const { error } = await supabase
    .from('addresses')
    .update({ is_default: true })
    .eq('id', addressId)
    .eq('user_id', userId)

  if (error) throw error
}
