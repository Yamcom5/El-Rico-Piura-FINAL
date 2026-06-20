import type { SupabaseClient } from '@supabase/supabase-js'

export interface PickupLocationV2 {
  id: string
  name: string
  address: string
  district: string
  city: string
  latitude: number | null
  longitude: number | null
  phone: string | null
  opening_hours: string | null
  is_active: boolean
  sort_order: number
}

export async function getActivePickupLocations(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('pickup_locations')
    .select('id, name, address, district, city, latitude, longitude, phone, opening_hours, is_active, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (error) throw error
  return (data || []) as PickupLocationV2[]
}
