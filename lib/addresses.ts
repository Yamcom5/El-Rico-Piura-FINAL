import type { SupabaseClient } from '@supabase/supabase-js'
import { isValidUuid, sanitizeText } from './security'

export interface CustomerAddress {
  id: string
  street: string
  number: string
  apartment?: string | null
  district: string
  city: string
  phone: string
  is_default: boolean
}

export interface AddressFormData {
  street: string
  number: string
  apartment: string
  district: string
  city: string
  phone: string
  is_default: boolean
}

export async function getCustomerAddresses(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })

  if (error) throw error
  return (data || []) as CustomerAddress[]
}

export async function saveCustomerAddress(
  supabase: SupabaseClient,
  userId: string,
  formData: AddressFormData,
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
  }

  if (addressId) {
    if (!isValidUuid(addressId)) throw new Error('Direccion invalida.')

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

export async function deleteCustomerAddress(
  supabase: SupabaseClient,
  userId: string,
  addressId: string,
) {
  if (!isValidUuid(addressId)) throw new Error('Direccion invalida.')

  const { error } = await supabase
    .from('addresses')
    .delete()
    .eq('id', addressId)
    .eq('user_id', userId)

  if (error) throw error
}

export async function setDefaultCustomerAddress(
  supabase: SupabaseClient,
  userId: string,
  addressId: string,
) {
  if (!isValidUuid(addressId)) throw new Error('Direccion invalida.')

  const { error: resetError } = await supabase
    .from('addresses')
    .update({ is_default: false })
    .eq('user_id', userId)

  if (resetError) throw resetError

  const { error } = await supabase
    .from('addresses')
    .update({ is_default: true })
    .eq('id', addressId)
    .eq('user_id', userId)

  if (error) throw error
}
