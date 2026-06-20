import { createClient } from '@/lib/supabase/server'
import { getAdminPickupLocations } from '@/lib/v2/admin'
import { PickupLocationsManager } from '@/components/v2/admin/pickup-locations-manager'

export default async function V2AdminPickupLocationsPage() {
  const supabase = await createClient()
  const pickupLocations = await getAdminPickupLocations(supabase)

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">Catálogo</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Locales de recojo</h1>
      </div>
      <PickupLocationsManager initial={pickupLocations} />
    </div>
  )
}
